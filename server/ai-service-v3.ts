/**
 * AI Service V3 - Two-Step Process
 * Step 1: Analysis → estimates 1RM and focus distribution
 * Step 2: Program → generates actual workout program
 */

import { callAIProvider, parseAIJSONResponse, ACTIVE_PROVIDER } from "./ai-providers";
import {
  ANALYSIS_SYSTEM_PROMPT,
  PROGRAM_SYSTEM_PROMPT,
  buildAnalysisUserPrompt,
  buildProgramUserPrompt,
  type AnalysisContext,
  type ProgramContext,
} from "./ai-prompts-v3";
import { z } from "zod";

// Step 1: Analysis Response Schema
const analysisResponseSchema = z.object({
  analysis_summary: z.string(),
  focus_distribution: z.object({
    styrka: z.number().min(0).max(100),
    volym: z.number().min(0).max(100),
    uthallighet: z.number().min(0).max(100),
    kondition: z.number().min(0).max(100),
  }),
  estimated_1rm_kg: z.object({
    bench_press: z.number().min(0),
    overhead_press: z.number().min(0),
    deadlift: z.number().min(0),
    squat: z.number().min(0),
    lat_pulldown: z.number().min(0),
  }),
});

export type AnalysisResponse = z.infer<typeof analysisResponseSchema>;

// Step 2: Program Response Schema
const exerciseSchema = z.object({
  order: z.number().int().min(1),
  exercise_name: z.string(),
  exercise_id: z.string().optional(),
  sets: z.number().int().min(1).max(10),
  reps: z.string(),
  rest_seconds: z.number().int().min(0).max(600),
  load_type: z.enum(["percentage_1rm", "rpe", "bodyweight", "fixed_weight"]),
  load_value: z.number().optional(),
  calculated_weight_kg: z.number().nullable().optional(),
  notes: z.string().nullable().optional(),
});

const workoutDaySchema = z.object({
  day_id: z.number().int().min(1),
  day_name: z.string(),
  focus_area: z.string().nullable().optional(),
  duration_minutes: z.number().int().min(15).max(180),
  exercises: z.array(exerciseSchema).min(1).max(15),
});

const programResponseSchema = z.object({
  program_name: z.string(),
  sport_specific_note: z.string().nullable().optional(),
  schedule: z.array(workoutDaySchema).min(1).max(10),
});

export type ProgramResponse = z.infer<typeof programResponseSchema>;

/**
 * Step 1: Analyze user profile and estimate 1RM + focus distribution
 */
export async function analyzeUserProfile(context: AnalysisContext): Promise<AnalysisResponse> {
  console.log(`[AI V3] Step 1: Analyzing user profile with ${ACTIVE_PROVIDER}...`);

  const systemPrompt = ANALYSIS_SYSTEM_PROMPT;
  const userPrompt = buildAnalysisUserPrompt(context);

  try {
    const response = await callAIProvider({
      systemPrompt,
      userPrompt,
      responseFormat: "json",
      maxTokens: 2000,
      temperature: 0.7,
    });

    const parsed = parseAIJSONResponse(response.content);
    const validated = analysisResponseSchema.parse(parsed);

    // Validate that focus distribution sums to 100
    const sum = validated.focus_distribution.styrka +
                validated.focus_distribution.volym +
                validated.focus_distribution.uthallighet +
                validated.focus_distribution.kondition;

    if (Math.abs(sum - 100) > 1) {
      console.warn(`[AI V3] Focus distribution sum is ${sum}, not 100. Normalizing...`);
      // Normalize to 100
      const factor = 100 / sum;
      validated.focus_distribution.styrka = Math.round(validated.focus_distribution.styrka * factor);
      validated.focus_distribution.volym = Math.round(validated.focus_distribution.volym * factor);
      validated.focus_distribution.uthallighet = Math.round(validated.focus_distribution.uthallighet * factor);
      validated.focus_distribution.kondition = 100 - 
        validated.focus_distribution.styrka -
        validated.focus_distribution.volym -
        validated.focus_distribution.uthallighet;
    }

    console.log(`[AI V3] ✅ Analysis complete`);
    console.log(`[AI V3] Focus: Styrka=${validated.focus_distribution.styrka}%, Volym=${validated.focus_distribution.volym}%, Uthållighet=${validated.focus_distribution.uthallighet}%, Kondition=${validated.focus_distribution.kondition}%`);

    return validated;
  } catch (error: any) {
    console.error(`[AI V3] ❌ Analysis failed:`, error.message);
    throw new Error(`Analysen misslyckades: ${error.message}`);
  }
}

/**
 * Step 2: Generate workout program based on analysis
 */
export async function generateWorkoutProgramV3(context: ProgramContext): Promise<ProgramResponse> {
  console.log(`[AI V3] Step 2: Generating workout program with ${ACTIVE_PROVIDER}...`);

  const systemPrompt = PROGRAM_SYSTEM_PROMPT;
  const userPrompt = buildProgramUserPrompt(context);

  try {
    const response = await callAIProvider({
      systemPrompt,
      userPrompt,
      responseFormat: "json",
      maxTokens: 16000,
      temperature: 0.7,
    });

    const parsed = parseAIJSONResponse(response.content);
    const validated = programResponseSchema.parse(parsed);

    // Validate session durations
    const targetDuration = context.sessionDuration;
    const minDuration = Math.floor(targetDuration * 0.9);
    const maxDuration = Math.ceil(targetDuration * 1.1);

    for (const day of validated.schedule) {
      if (day.duration_minutes < minDuration || day.duration_minutes > maxDuration) {
        console.warn(`[AI V3] Day ${day.day_id} duration ${day.duration_minutes} min is outside target range ${minDuration}-${maxDuration} min`);
      }
    }

    console.log(`[AI V3] ✅ Program generated: ${validated.schedule.length} days`);
    validated.schedule.forEach((day, idx) => {
      console.log(`[AI V3]   Day ${idx + 1} (${day.day_name}): ${day.exercises.length} exercises, ${day.duration_minutes} min`);
    });

    return validated;
  } catch (error: any) {
    console.error(`[AI V3] ❌ Program generation failed:`, error.message);
    throw new Error(`Programgenerering misslyckades: ${error.message}`);
  }
}

/**
 * Complete two-step process: Analysis → Program
 */
export async function generateWorkoutProgramComplete(
  analysisContext: AnalysisContext,
  availableEquipment: string[]
): Promise<ProgramResponse> {
  console.log(`[AI V3] Starting complete generation process with ${ACTIVE_PROVIDER}...`);

  // Step 1: Analysis
  const analysis = await analyzeUserProfile(analysisContext);

  // Step 2: Program (using analysis results)
  const programContext: ProgramContext = {
    ...analysisContext,
    focusDistribution: {
      strength: analysis.focus_distribution.styrka,
      hypertrophy: analysis.focus_distribution.volym,
      endurance: analysis.focus_distribution.uthallighet,
      cardio: analysis.focus_distribution.kondition,
    },
    estimated1RM: {
      benchPress: analysis.estimated_1rm_kg.bench_press,
      overheadPress: analysis.estimated_1rm_kg.overhead_press,
      deadlift: analysis.estimated_1rm_kg.deadlift,
      squat: analysis.estimated_1rm_kg.squat,
      latPulldown: analysis.estimated_1rm_kg.lat_pulldown,
    },
    availableEquipment,
  };

  const program = await generateWorkoutProgramV3(programContext);

  console.log(`[AI V3] ✅ Complete generation process finished`);

  return program;
}

