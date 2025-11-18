import { db } from "./db";
import { exercises, unmappedExercises } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

/**
 * Exercise Matching System
 * Strategy B: Fuzzy matching with admin review for unmapped exercises
 * 
 * This service matches AI-generated exercise names to our catalog using:
 * 1. Name normalization (lowercase, remove punctuation)
 * 2. Alias mapping (common variations)
 * 3. Levenshtein distance (edit distance)
 * 4. Logging unmapped exercises for admin review
 */

// Normalize exercise name for matching
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove punctuation
    .replace(/\s+/g, ' ')    // Normalize whitespace
    .trim();
}

// Calculate Levenshtein distance (edit distance) between two strings
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  // Initialize first column and row
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  // Fill in the rest of the matrix
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// Common exercise name aliases (AI might generate these variations)
const exerciseAliases: Record<string, string[]> = {
  "Knäböj": ["knäböj", "back squat", "backsquat", "squat", "barbell squat"],
  "Bänkpress med skivstång": ["bänkpress", "bench press", "barbell bench press", "flat bench press"],
  "Marklyft": ["marklyft", "deadlift", "conventional deadlift"],
  "Axelpress stående": ["axelpress", "overhead press", "shoulder press", "military press", "standing press"],
  "Latsdrag (brett grepp)": ["latsdrag", "lat pulldown", "lat pull down", "wide grip pulldown"],
  "Rodd framåtlutad med skivstång": ["rodd", "barbell row", "bent over row", "pendlay row"],
  "Bicepscurl med skivstång": ["bicepscurl", "barbell curl", "bicep curl"],
  "Triceps pushdown kabel (stång)": ["triceps pushdown", "cable pushdown", "tricep pushdown"],
  "Benpress": ["benpress", "leg press"],
  "Bencurl liggande": ["bencurl", "leg curl", "lying leg curl", "hamstring curl"],
  "Benförlängning": ["benförlängning", "leg extension"],
  "Vadpress stående": ["vadpress", "calf raise", "standing calf raise"],
  "Armhävning": ["armhävning", "push up", "pushup", "push-up"],
  "Chins": ["chins", "pull up", "pullup", "pull-up"],
  "Dips": ["dips", "parallel bar dip", "tricep dip"],
  "Plankan": ["plankan", "plank", "front plank"],
  "Crunch": ["crunch", "ab crunch", "abdominal crunch"],
  "Höftlyft med skivstång": ["höftlyft", "hip thrust", "barbell hip thrust", "glute bridge"],
  "Sidan lyft": ["sidan lyft", "lateral raise", "side raise", "dumbbell lateral raise"],
  "Framåtlyft": ["framåtlyft", "front raise"],
  "Bakåtlyft med hantlar": ["bakåtlyft", "rear delt fly", "rear delt raise", "reverse fly"],
  "Bänkpress lutande bänk med skivstång": ["incline bench", "incline press", "incline barbell bench"],
  "Bänkpress med hantlar": ["dumbbell bench", "dumbbell press", "db bench press"],
  "Rumänsk marklyft": ["rumänsk marklyft", "romanian deadlift", "rdl", "stiff leg deadlift"],
  "Utfallssteg gående": ["utfallssteg", "walking lunge", "lunges", "forward lunge"],
  "Bulgariska splitknäböj": ["bulgarian split squat", "split squat", "rear foot elevated split squat"],
  "Hammer curl": ["hammer curl", "neutral grip curl"],
  "Preacher curl": ["preacher curl", "scott curl"],
  "Face pulls": ["face pull", "rear delt pull"],
  "Farmers walk": ["farmers walk", "farmer carry", "farmers carry"],
  "Kettlebell swing": ["kettlebell swing", "kb swing"],
};

// Build reverse alias map for faster lookup
const aliasToCanonical: Map<string, string> = new Map();
for (const [canonical, aliases] of Object.entries(exerciseAliases)) {
  for (const alias of aliases) {
    aliasToCanonical.set(normalizeName(alias), canonical);
  }
}

interface MatchResult {
  matched: boolean;
  exerciseName: string | null;
  confidence: 'exact' | 'alias' | 'fuzzy' | 'none';
  distance?: number;
}

/**
 * Match an AI-generated exercise name to our catalog
 * Returns the canonical Swedish name if found, or null if no match
 */
export async function matchExercise(aiGeneratedName: string): Promise<MatchResult> {
  const normalized = normalizeName(aiGeneratedName);
  
  // Step 1: Try exact match on normalized name (both Swedish and English)
  const exactMatch = await db
    .select()
    .from(exercises)
    .where(
      sql`LOWER(REGEXP_REPLACE(${exercises.name}, '[^\\w\\s]', '', 'g')) = ${normalized}
       OR LOWER(REGEXP_REPLACE(${exercises.nameEn}, '[^\\w\\s]', '', 'g')) = ${normalized}`
    )
    .limit(1);

  if (exactMatch.length > 0) {
    return {
      matched: true,
      exerciseName: exactMatch[0].name,
      confidence: 'exact',
    };
  }

  // Step 2: Try alias matching
  const canonicalFromAlias = aliasToCanonical.get(normalized);
  if (canonicalFromAlias) {
    const aliasMatch = await db
      .select()
      .from(exercises)
      .where(eq(exercises.name, canonicalFromAlias))
      .limit(1);

    if (aliasMatch.length > 0) {
      return {
        matched: true,
        exerciseName: aliasMatch[0].name,
        confidence: 'alias',
      };
    }
  }

  // Step 3: Try fuzzy matching (Levenshtein distance)
  const allExercises = await db.select().from(exercises);
  
  let bestMatch: typeof allExercises[0] | null = null;
  let bestDistance = Infinity;
  const threshold = 5; // Max edit distance to accept

  for (const exercise of allExercises) {
    const distanceSwedish = levenshteinDistance(normalized, normalizeName(exercise.name));
    const distanceEnglish = exercise.nameEn 
      ? levenshteinDistance(normalized, normalizeName(exercise.nameEn))
      : Infinity;
    
    const minDistance = Math.min(distanceSwedish, distanceEnglish);
    
    if (minDistance < bestDistance && minDistance <= threshold) {
      bestDistance = minDistance;
      bestMatch = exercise;
    }
  }

  if (bestMatch) {
    return {
      matched: true,
      exerciseName: bestMatch.name,
      confidence: 'fuzzy',
      distance: bestDistance,
    };
  }

  // Step 4: No match found - auto-expand catalog
  const newExerciseName = await createExerciseFromAI(aiGeneratedName);
  
  if (newExerciseName) {
    return {
      matched: true,
      exerciseName: newExerciseName,
      confidence: 'none', // Auto-created, no prior match
    };
  }

  // Fallback: log as unmapped if creation fails
  await logUnmappedExercise(aiGeneratedName, null);

  return {
    matched: false,
    exerciseName: null,
    confidence: 'none',
  };
}

/**
 * Auto-expand catalog: Create new exercise from AI-generated name
 * Tries to determine if name is Swedish or English and populates accordingly
 */
async function createExerciseFromAI(aiGeneratedName: string): Promise<string | null> {
  try {
    // Check if exercise already exists (avoid duplicates)
    const existing = await db
      .select()
      .from(exercises)
      .where(eq(exercises.name, aiGeneratedName))
      .limit(1);

    if (existing.length > 0) {
      return existing[0].name;
    }

    // Determine if name is likely Swedish or English based on character set
    const hasSwedishChars = /[åäöÅÄÖ]/.test(aiGeneratedName);
    const isSwedish = hasSwedishChars || aiGeneratedName.toLowerCase().includes('böj') || 
                      aiGeneratedName.toLowerCase().includes('press') ||
                      aiGeneratedName.toLowerCase().includes('lyft');

    // Create new exercise with minimal metadata
    const [newExercise] = await db.insert(exercises).values({
      name: aiGeneratedName,
      nameEn: isSwedish ? null : aiGeneratedName, // If English, use as nameEn
      category: 'strength', // Default category
      difficulty: 'intermediate',
      primaryMuscles: ['unknown'], // Placeholder
      secondaryMuscles: [],
      requiredEquipment: ['unknown'], // Placeholder
      isCompound: false,
      youtubeUrl: null, // No video yet - admin can add later
      videoType: null,
    }).returning();

    console.log(`[AUTO-EXPAND] Created new exercise: ${newExercise.name} (AI-generated)`);

    return newExercise.name;
  } catch (error) {
    console.error(`[AUTO-EXPAND] Failed to create exercise "${aiGeneratedName}":`, error);
    return null;
  }
}

/**
 * Log an unmapped exercise for admin review
 * Increments count if already exists, creates new entry otherwise
 */
async function logUnmappedExercise(aiName: string, suggestedMatch: string | null) {
  try {
    // Try to find existing unmapped exercise
    const existing = await db
      .select()
      .from(unmappedExercises)
      .where(eq(unmappedExercises.aiName, aiName))
      .limit(1);

    if (existing.length > 0) {
      // Increment count and update lastSeen
      await db
        .update(unmappedExercises)
        .set({
          count: sql`${unmappedExercises.count} + 1`,
          lastSeen: new Date(),
        })
        .where(eq(unmappedExercises.aiName, aiName));
    } else {
      // Create new entry
      await db.insert(unmappedExercises).values({
        aiName,
        suggestedMatch,
        count: 1,
        firstSeen: new Date(),
        lastSeen: new Date(),
      });
    }
  } catch (error) {
    console.error(`Failed to log unmapped exercise "${aiName}":`, error);
  }
}

/**
 * Get all unmapped exercises sorted by count (most frequent first)
 * Used by admin endpoint
 */
export async function getUnmappedExercises() {
  return await db
    .select()
    .from(unmappedExercises)
    .orderBy(sql`${unmappedExercises.count} DESC`);
}
