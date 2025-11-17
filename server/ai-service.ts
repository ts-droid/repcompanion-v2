import type { UserProfile, UserEquipment } from "@shared/schema";
import { z } from "zod";

const exerciseSchema = z.object({
  exerciseKey: z.string(),
  exerciseTitle: z.string(),
  sets: z.number().int().min(1).max(10),
  reps: z.string(),
  restSeconds: z.number().int().min(0).max(600),
  notes: z.string().optional(),
  equipment: z.array(z.string()).min(0),
  muscleGroups: z.array(z.string()).optional(),
});

const sessionSchema = z.object({
  sessionName: z.string(),
  sessionType: z.string(),
  exercises: z.array(exerciseSchema).min(1).max(15),
});

const phaseSchema = z.object({
  phaseName: z.string(),
  weekRange: z.string(),
  sessions: z.array(sessionSchema).min(1).max(10),
});

const workoutProgramSchema = z.object({
  programName: z.string(),
  duration: z.string(),
  phases: z.array(phaseSchema).min(1).max(10),
});

export type WorkoutProgram = z.infer<typeof workoutProgramSchema>;

// Schema for DeepSeek Reasoner workout generation (user's template)
const weeklySessionSchema = z.object({
  session_number: z.number(),
  session_name: z.string(),
  session_type: z.string(),
  estimated_duration_minutes: z.number(),
  warmup: z.array(z.object({
    exercise_name: z.string(),
    sets: z.number(),
    reps_or_duration: z.string(),
    notes: z.string(),
  })),
  main_work: z.array(z.object({
    exercise_name: z.string(),
    sets: z.number(),
    reps: z.string(),
    rest_seconds: z.number(),
    tempo: z.string(),
    suggested_weight_kg: z.number().nullable(),
    suggested_weight_notes: z.string().nullable(),
    target_muscles: z.array(z.string()),
    required_equipment: z.array(z.string()),
    technique_cues: z.array(z.string()),
  })),
  cooldown: z.array(z.object({
    exercise_name: z.string(),
    duration_or_reps: z.string(),
    notes: z.string(),
  })),
});

const deepSeekWorkoutProgramSchema = z.object({
  user_profile: z.object({
    gender: z.string(),
    age: z.number(),
    weight_kg: z.number(),
    height_cm: z.number(),
    training_level: z.string(),
    main_goal: z.string(),
    distribution: z.object({
      strength_percent: z.number(),
      hypertrophy_percent: z.number(),
      endurance_percent: z.number(),
      cardio_percent: z.number(),
    }),
    sessions_per_week: z.number(),
    session_length_minutes: z.number(),
    available_equipment: z.array(z.string()),
  }),
  program_overview: z.object({
    week_focus_summary: z.string(),
    expected_difficulty: z.string(),
    notes_on_progression: z.string(),
  }),
  weekly_sessions: z.array(weeklySessionSchema),
});

export type DeepSeekWorkoutProgram = z.infer<typeof deepSeekWorkoutProgramSchema>;

/**
 * Generate workout program using DeepSeek Reasoner model
 * Uses the user's comprehensive training physiologist prompt template
 */
export async function generateWorkoutProgramWithReasoner(
  systemPrompt: string,
  userPrompt: string
): Promise<DeepSeekWorkoutProgram> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  
  if (!apiKey) {
    console.error("DEEPSEEK_API_KEY environment variable is not configured");
    throw new Error("AI service is not configured. Please contact support.");
  }

  try {
    console.log("Calling DeepSeek Reasoner API...");
    
    const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-reasoner",
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: userPrompt,
          }
        ],
        temperature: 0.7,
        max_tokens: 16000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("DeepSeek API error:", errorText);
      throw new Error(`DeepSeek API error: ${response.status}`);
    }

    const data = await response.json() as any;
    const content = data.choices?.[0]?.message?.content;

    if (!content || typeof content !== 'string') {
      console.error("Invalid DeepSeek response:", data);
      throw new Error("No content in DeepSeek response");
    }

    // Clean up the response - remove markdown and extra whitespace
    let cleanedContent = content.trim();
    cleanedContent = cleanedContent.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
    
    let rawProgram;
    try {
      rawProgram = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error("Initial JSON parse failed:", parseError);
      console.error("Raw content (first 1000 chars):", cleanedContent.substring(0, 1000));
      
      // Attempt to fix common JSON issues
      const fixedContent = cleanedContent
        .replace(/([,\s])"(\w+)":/g, '$1"$2":')
        .replace(/,\s*}/g, '}')
        .replace(/,\s*]/g, ']')
        .trim();
      
      try {
        rawProgram = JSON.parse(fixedContent);
        console.log("JSON repair successful");
      } catch (retryError) {
        console.error("JSON repair failed");
        throw new Error("AI service returned invalid JSON format. Please try again.");
      }
    }
    
    // Validate against schema
    const validatedProgram = deepSeekWorkoutProgramSchema.parse(rawProgram);
    console.log("Successfully generated and validated workout program");

    return validatedProgram;
  } catch (error) {
    console.error("Error generating workout program with Reasoner:", error);
    throw error;
  }
}

export async function generateWorkoutProgram(
  profile: UserProfile,
  equipment: UserEquipment[]
): Promise<WorkoutProgram> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  
  if (!apiKey) {
    console.error("DEEPSEEK_API_KEY environment variable is not configured");
    throw new Error("AI service is not configured. Please contact support.");
  }

  const equipmentList = equipment.map(e => e.equipmentName).join(", ");
  
  // Calculate mathematically consistent workout volume using intersection approach
  // Global bounds
  const MIN_SETS_PER_EX = 2;
  const MAX_SETS_PER_EX = 5;
  const MIN_EXERCISES = 2;
  const MAX_EXERCISES = 10;
  
  const sessionDuration = Math.max(15, profile.sessionDuration || 60);
  const workTime = sessionDuration - 5;
  const targetSets = Math.max(4, Math.floor(workTime / 2.5));
  
  // Step 1: Compute duration-derived total set window
  // CRITICAL: maxSets × 2.5 min + 5 min warmup must NOT exceed sessionDuration
  // Therefore: maxSets ≤ floor(workTime / 2.5) = targetSets
  const durationMinSets = Math.max(4, Math.floor(targetSets * 0.8)); // Allow 20% lower
  const durationMaxSets = targetSets; // Never exceed targetSets to stay within sessionDuration
  
  // Step 2: Initial exercise range from duration totals
  let minExercises = Math.max(MIN_EXERCISES, Math.ceil(durationMinSets / MAX_SETS_PER_EX));
  let maxExercises = Math.min(MAX_EXERCISES, Math.floor(durationMaxSets / MIN_SETS_PER_EX));
  
  // Ensure min ≤ max
  if (minExercises > maxExercises) {
    minExercises = maxExercises;
  }
  
  // Step 3: Initial sets per exercise range
  let minSetsPerExercise = Math.max(MIN_SETS_PER_EX, Math.floor(durationMinSets / maxExercises));
  let maxSetsPerExercise = Math.min(MAX_SETS_PER_EX, Math.ceil(durationMaxSets / minExercises));
  
  // Clamp to ensure min ≤ max
  minSetsPerExercise = Math.min(minSetsPerExercise, MAX_SETS_PER_EX);
  if (maxSetsPerExercise < minSetsPerExercise) {
    maxSetsPerExercise = minSetsPerExercise;
  }
  
  // Step 4: Compute feasible totals from exercise and per-exercise ranges
  const feasibleMinSets = minExercises * minSetsPerExercise;
  const feasibleMaxSets = maxExercises * maxSetsPerExercise;
  
  // Step 5: Intersect duration window with feasible window
  const finalMinSets = Math.max(durationMinSets, feasibleMinSets);
  const finalMaxSets = Math.min(durationMaxSets, feasibleMaxSets);
  
  // Step 6: If intersection is empty, tighten feasible range
  let adjustedMinSets = finalMinSets;
  let adjustedMaxSets = finalMaxSets;
  
  if (finalMinSets > finalMaxSets) {
    // Intersection is empty - use duration window but clamp to feasible range
    adjustedMinSets = Math.max(feasibleMinSets, Math.min(durationMinSets, feasibleMaxSets));
    adjustedMaxSets = Math.min(feasibleMaxSets, Math.max(durationMaxSets, feasibleMinSets));
  }
  
  const exerciseRange = `${minExercises}-${maxExercises}`;
  const setsPerExerciseRange = `${minSetsPerExercise}-${maxSetsPerExercise}`;
  const totalSetRange = `${adjustedMinSets}-${adjustedMaxSets}`;
  
  const prompt = `You are an expert fitness coach. Generate a personalized workout program based on these user preferences:

**Training Goals:**
- Strength focus: ${profile.goalStrength}/100
- Volume focus: ${profile.goalVolume}/100
- Endurance focus: ${profile.goalEndurance}/100
- Cardio focus: ${profile.goalCardio}/100

**Schedule:**
- Sessions per week: ${profile.sessionsPerWeek}
- Session duration: ${sessionDuration} minutes (INCLUDING warmup and rest periods)

**Available Equipment:**
${equipmentList || "Bodyweight only"}

**SESSION DURATION GUIDANCE:**
To match the ${sessionDuration}-minute target:
- Warmup: ~5 minutes
- Main work: ~${workTime} minutes (approximately ${targetSets} sets × 2.5 min per set)
- Each set includes exercise execution + rest period

**VOLUME TARGET (these numbers are mathematically consistent):**
- Aim for ${exerciseRange} exercises per session
- Each exercise should have ${setsPerExerciseRange} sets
- Total sets per session: ${totalSetRange}
- This volume ensures the session fills the ${sessionDuration}-minute timeframe

Generate a complete 4-week training program. Return ONLY a valid JSON object with this exact structure (no markdown, no explanation):

{
  "programName": "Program name based on primary goals",
  "duration": "4 weeks",
  "phases": [
    {
      "phaseName": "Week 1-2: Foundation",
      "weekRange": "1-2",
      "sessions": [
        {
          "sessionName": "Upper Body Strength",
          "sessionType": "strength",
          "exercises": [
            {
              "exerciseKey": "barbell_bench_press",
              "exerciseTitle": "Barbell Bench Press",
              "sets": 4,
              "reps": "6-8",
              "restSeconds": 180,
              "notes": "Focus on controlled eccentric",
              "equipment": ["Barbell", "Bench"],
              "muscleGroups": ["Chest", "Triceps", "Shoulders"]
            }
          ]
        }
      ]
    }
  ]
}

CRITICAL RULES:
- Create ${profile.sessionsPerWeek} different sessions per week
- Aim for ${exerciseRange} exercises with ${setsPerExerciseRange} sets each (total: ${totalSetRange} sets per session)
- This volume is designed to fill the ${sessionDuration}-minute session duration
- Only use exercises with available equipment: ${equipmentList || "bodyweight"}
- Every exercise MUST have "equipment" array (use exact names: ${equipmentList}) and "muscleGroups" array
- Include 2 phases: Week 1-2 and Week 3-4
- Balance the exercises across different muscle groups for each session
- Respond ONLY with valid JSON, NO explanations, NO markdown`;

  try {
    const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          {
            role: "system",
            content: "You are a professional fitness coach. You only respond with valid JSON."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 3000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("DeepSeek API error:", errorText);
      throw new Error(`DeepSeek API error: ${response.status}`);
    }

    const data = await response.json() as any;
    const content = data.choices?.[0]?.message?.content;

    if (!content || typeof content !== 'string') {
      console.error("Invalid DeepSeek response:", data);
      throw new Error("No content in DeepSeek response");
    }

    let cleanedContent = content.trim();
    
    cleanedContent = cleanedContent.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
    
    cleanedContent = cleanedContent.replace(/\n/g, ' ').replace(/\s+/g, ' ');
    
    let rawProgram;
    try {
      rawProgram = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error("Initial JSON parse failed, attempting repair:", parseError);
      console.error("Raw content (first 500 chars):", cleanedContent.substring(0, 500));
      
      const fixedContent = cleanedContent
        .replace(/([,\s])"(\w+)":/g, '$1"$2":')
        .replace(/,\s*}/g, '}')
        .replace(/,\s*]/g, ']')
        .trim();
      
      try {
        rawProgram = JSON.parse(fixedContent);
        console.log("JSON repair successful");
      } catch (retryError) {
        console.error("JSON repair failed, cannot parse AI response");
        throw new Error("AI service returned invalid JSON format. Please try again.");
      }
    }
    
    const validatedProgram = workoutProgramSchema.parse(rawProgram);

    return validatedProgram;
  } catch (error) {
    console.error("Error generating workout program:", error);
    throw error;
  }
}
