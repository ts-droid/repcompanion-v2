/**
 * Adapter to convert V3 program format to existing DeepSeek format
 * This allows us to use V3 without breaking existing code
 */

import { generateWorkoutProgramComplete, type AnalysisContext } from "./ai-service-v3";
import type { DeepSeekWorkoutProgram } from "./ai-service";

/**
 * Convert V3 ProgramResponse to DeepSeekWorkoutProgram format
 */
export function convertV3ToDeepSeekFormat(v3Program: any): DeepSeekWorkoutProgram {
  const weeklySessions = v3Program.schedule.map((day: any, weekIndex: number) => {
    const mainWork = day.exercises.map((exercise: any) => ({
      exercise_name: exercise.exercise_name,
      sets: exercise.sets,
      reps: exercise.reps,
      rest_seconds: exercise.rest_seconds,
      tempo: "2-0-2", // Default
      suggested_weight_kg: exercise.calculated_weight_kg,
      suggested_weight_notes: exercise.notes || (exercise.load_type === "rpe" ? `RPE ${exercise.load_value}` : ""),
      target_muscles: [], // V3 doesn't provide this
      required_equipment: exercise.exercise_id ? [exercise.exercise_id] : [],
      technique_cues: [],
    }));

    return {
      session_name: day.day_name,
      session_id: day.day_id,
      estimated_duration_minutes: day.duration_minutes,
      main_work: mainWork,
      cooldown: [
        {
          exercise_name: "Static Stretching",
          duration_or_reps: "5 min",
          notes: "Focus on worked muscle groups",
        }
      ],
    };
  });

  return {
    program_overview: {
      week_focus_summary: v3Program.sport_specific_note || v3Program.program_name,
      expected_difficulty: "Van", // Default
      notes_on_progression: "Följ programmets progression och öka vikterna gradvis.",
    },
    weekly_sessions: weeklySessions,
  };
}

/**
 * Generate workout program using V3 (two-step process)
 * Returns in DeepSeek format for compatibility
 */
export async function generateWorkoutProgramV3Adapter(
  analysisContext: AnalysisContext,
  availableEquipment: string[]
): Promise<DeepSeekWorkoutProgram> {
  const v3Program = await generateWorkoutProgramComplete(analysisContext, availableEquipment);
  return convertV3ToDeepSeekFormat(v3Program);
}

