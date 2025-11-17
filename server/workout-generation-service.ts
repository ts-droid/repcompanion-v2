import { db } from "./db";
import { userProfiles, userEquipment, equipmentCatalog, programTemplates } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

/**
 * Workout Generation Service
 * 
 * Aggregates user profile data, equipment, and 1RM values to build
 * prompts for DeepSeek API workout program generation.
 * 
 * This service implements the hybrid approach:
 * - DeepSeek generates the workout program structure
 * - Weight calculations are done locally using 1RM formulas
 */

export interface WorkoutGenerationInput {
  gender: string;
  age: number;
  weight_kg: number;
  height_cm: number;
  training_level: string;
  main_goal: string;
  motivation_type?: string;
  specific_sport?: string;
  distribution: {
    strength_percent: number;
    hypertrophy_percent: number;
    endurance_percent: number;
    cardio_percent: number;
  };
  sessions_per_week: number;
  session_length_minutes: number;
  available_equipment: string[];
  one_rm_values?: {
    bench?: number;
    ohp?: number;
    deadlift?: number;
    squat?: number;
    latpull?: number;
  };
}

export class WorkoutGenerationService {
  /**
   * Get all user data needed for workout generation
   */
  async getUserWorkoutData(userId: string): Promise<WorkoutGenerationInput | null> {
    // Fetch user profile
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId));

    if (!profile) {
      return null;
    }

    // Fetch user's equipment
    const userEquipmentList = await db
      .select({
        name: userEquipment.equipmentName,
      })
      .from(userEquipment)
      .where(eq(userEquipment.userId, userId));

    // Get unique equipment names
    const availableEquipment = Array.from(new Set(userEquipmentList.map(e => e.name)));

    // Map sex to gender format expected by DeepSeek
    const genderMap: Record<string, string> = {
      'man': 'Man',
      'kvinna': 'Kvinna',
      'male': 'Man',
      'female': 'Kvinna',
      'icke-binär': 'Icke-binär',
      'annat': 'Annat'
    };
    const gender = genderMap[profile.sex?.toLowerCase() || ''] || 'Annat';

    // Map motivation type to main_goal (backwards compatible with old trainingGoals)
    const goalMap: Record<string, string> = {
      'fitness': 'Generell fitness',
      'rehabilitering': 'Rehabilitering',
      'hälsa_livsstil': 'Hälsa och livsstil',
      'sport': 'Sportprestation',
      // Old values for backwards compatibility
      'hälsa': 'Generell fitness',
      'styrka': 'Muskelökning',
      'estetik': 'Muskelökning',
    };
    const motivation_type = profile.motivationType || profile.trainingGoals || 'fitness';
    const main_goal = goalMap[motivation_type.toLowerCase()] || 'Generell fitness';

    // Map training level from Swedish to display format
    const levelMap: Record<string, string> = {
      'nybörjare': 'Nybörjare',
      'van': 'Van',
      'mycket_van': 'Mycket van',
      'elit': 'Elit',
      // Old values for backwards compatibility
      'mellannivå': 'Van',
      'avancerad': 'Mycket van',
    };
    let training_level = levelMap[profile.trainingLevel?.toLowerCase() || ''] || 'Van';
    
    // If no explicit training level and user has 1RM data, we can estimate
    if (!profile.trainingLevel && profile.oneRmBench) {
      // Basic heuristic: if they track 1RM, they're likely intermediate+
      training_level = 'Van';
    }

    return {
      gender,
      age: profile.age || 30,
      weight_kg: profile.bodyWeight || 75,
      height_cm: profile.height || 175,
      training_level,
      main_goal,
      motivation_type,
      specific_sport: profile.specificSport || undefined,
      distribution: {
        strength_percent: profile.goalStrength || 50,
        hypertrophy_percent: profile.goalVolume || 50,
        endurance_percent: profile.goalEndurance || 50,
        cardio_percent: profile.goalCardio || 50,
      },
      sessions_per_week: profile.sessionsPerWeek || 3,
      session_length_minutes: profile.sessionDuration || 60,
      available_equipment: availableEquipment,
      one_rm_values: {
        bench: profile.oneRmBench || undefined,
        ohp: profile.oneRmOhp || undefined,
        deadlift: profile.oneRmDeadlift || undefined,
        squat: profile.oneRmSquat || undefined,
        latpull: profile.oneRmLatpull || undefined,
      },
    };
  }

  /**
   * Build the user content for DeepSeek API request
   * This matches the template format provided by the user
   */
  buildUserPrompt(data: WorkoutGenerationInput): string {
    // Format equipment list as JSON array string
    const equipmentList = data.available_equipment
      .map(e => `"${e}"`)
      .join(',\n    ');

    const promptData: any = {
      gender: data.gender,
      age: data.age,
      weight_kg: data.weight_kg,
      height_cm: data.height_cm,
      training_level: data.training_level,
      main_goal: data.main_goal,
      distribution: {
        strength_percent: data.distribution.strength_percent,
        hypertrophy_percent: data.distribution.hypertrophy_percent,
        endurance_percent: data.distribution.endurance_percent,
        cardio_percent: data.distribution.cardio_percent,
      },
      sessions_per_week: data.sessions_per_week,
      session_length_minutes: data.session_length_minutes,
      available_equipment: data.available_equipment,
    };

    // Add sport-specific information if available
    if (data.motivation_type === "sport" && data.specific_sport) {
      promptData.specific_sport = data.specific_sport;
      promptData.sport_note = `Användaren tränar ${data.specific_sport} och behöver ett program som stödjer denna sport.`;
    }

    return JSON.stringify(promptData, null, 2) + '\n\nSkapa nu träningsprogrammet enligt schemat i systemmeddelandet ovan och returnera ENDAST JSON-objektet.';
  }

  /**
   * Get system prompt from the template
   * This is the comprehensive training physiologist prompt
   */
  getSystemPrompt(): string {
    return `Du är en licensierad träningsfysiolog och expert på styrketräning, nutrition, biomekanik och träningsperiodisering. Du skapar säkra, effektiva och individanpassade träningsprogram baserat på användarens data. Ta alltid hänsyn till ålder, träningsnivå, utrustning och återhämtning.

VIKTIGT:
- Svara ALLTID med ENDAST ett giltigt JSON-objekt.
- Använd EXAKT den datastruktur som definieras nedan.
- Inga förklaringar, ingen markdown, ingen extra text – bara JSON.
- Alla nycklar ska alltid finnas med. Om något inte är relevant, sätt värdet till null eller tom array.
- Alla texter ska vara på svenska.

KRITISKT - PASSLÄNGD (estimated_duration_minutes):
- Användarens session_length_minutes är ABSOLUT och MÅSTE respekteras.
- Varje pass MÅSTE ha estimated_duration_minutes inom ±5 minuter från session_length_minutes.
- Om session_length_minutes är 45, måste ALLA pass vara mellan 40-50 minuter.
- Justera antal övningar, set och vilotider för att matcha måltiden EXAKT.
- Detta valideras automatiskt - program som inte följer detta KOMMER ATT AVVISAS.

VIKTFÖRSLAG:
- För varje styrkeövning i huvuddelen ska du ge ett rimligt förslag på startvikt (i kg) för en normalt tränad individ i användarens ålder.
- Justera vikten konservativt uppåt eller nedåt beroende på ålder och träningsnivå.
- För kroppsviktsövningar eller maskiner där vikt inte är relevant: sätt suggested_weight_kg till null och förklara i suggested_weight_notes.

OUTPUT-SCHEMA (obligatoriskt):

{
  "user_profile": {
    "gender": "string",
    "age": 0,
    "weight_kg": 0,
    "height_cm": 0,
    "training_level": "string",
    "main_goal": "string",
    "distribution": {
      "strength_percent": 0,
      "hypertrophy_percent": 0,
      "endurance_percent": 0,
      "cardio_percent": 0
    },
    "sessions_per_week": 0,
    "session_length_minutes": 0,
    "available_equipment": ["string"]
  },
  "program_overview": {
    "week_focus_summary": "string",
    "expected_difficulty": "string",
    "notes_on_progression": "string"
  },
  "weekly_sessions": [
    {
      "session_number": 0,
      "session_name": "string",
      "session_type": "string",
      "estimated_duration_minutes": 0,
      "warmup": [
        {
          "exercise_name": "string",
          "sets": 0,
          "reps_or_duration": "string",
          "notes": "string"
        }
      ],
      "main_work": [
        {
          "exercise_name": "string",
          "sets": 0,
          "reps": "string",
          "rest_seconds": 0,
          "tempo": "string",
          "suggested_weight_kg": 0,
          "suggested_weight_notes": "string",
          "target_muscles": ["string"],
          "required_equipment": ["string"],
          "technique_cues": ["string"]
        }
      ],
      "cooldown": [
        {
          "exercise_name": "string",
          "duration_or_reps": "string",
          "notes": "string"
        }
      ]
    }
  ]
}`;
  }

  /**
   * Check if user can generate a new program
   * Returns { allowed: boolean, remaining: number, resetDate: Date | null }
   * Limits to 5 generations per week (Monday-Sunday)
   */
  async canGenerateProgram(userId: string): Promise<{ allowed: boolean; remaining: number; resetDate: Date | null }> {
    const profile = await db
      .select({
        programGenerationsThisWeek: userProfiles.programGenerationsThisWeek,
        weekStartDate: userProfiles.weekStartDate,
      })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    if (profile.length === 0) {
      return { allowed: true, remaining: 5, resetDate: null };
    }

    const now = new Date();
    const weekStart = profile[0].weekStartDate;
    const generationsThisWeek = profile[0].programGenerationsThisWeek || 0;

    // Check if we need to reset the week counter
    // Week starts on Monday
    const currentWeekStart = this.getWeekStart(now);
    const needsReset = !weekStart || weekStart < currentWeekStart;

    if (needsReset) {
      // New week - reset counter
      return { allowed: true, remaining: 5, resetDate: this.getWeekEnd(currentWeekStart) };
    }

    // Check if user has reached the limit
    const remaining = Math.max(0, 5 - generationsThisWeek);
    const allowed = generationsThisWeek < 5;
    const resetDate = this.getWeekEnd(currentWeekStart);

    return { allowed, remaining, resetDate };
  }

  /**
   * Get the start of the week (Monday 00:00:00)
   */
  private getWeekStart(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  /**
   * Get the end of the week (Sunday 23:59:59)
   */
  private getWeekEnd(weekStart: Date): Date {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 6);
    d.setHours(23, 59, 59, 999);
    return d;
  }
}

export const workoutGenerationService = new WorkoutGenerationService();
