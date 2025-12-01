import { db } from "./db";
import { programGenerationJobs } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { workoutGenerationService, type WorkoutGenerationInput } from "./workout-generation-service";
import { generateWorkoutProgramWithVersionSwitch } from "./ai-service";
import { generateWorkoutProgramV3Adapter } from "./ai-service-v3-adapter";
import { storage } from "./storage";

// Use V3 if AI_VERSION env variable is set to "v3"
const USE_AI_V3 = process.env.AI_VERSION === "v3";

export type JobStatus = "queued" | "generating" | "completed" | "failed";

export interface GenerationJob {
  id: string;
  userId: string;
  status: JobStatus;
  progress: number;
  inputParams: WorkoutGenerationInput;
  resultData?: any;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Create a new program generation job
 */
export async function createGenerationJob(
  userId: string,
  input: WorkoutGenerationInput
): Promise<string> {
  const [job] = await db
    .insert(programGenerationJobs)
    .values({
      userId,
      status: "queued",
      progress: 0,
      inputParams: input as any,
    })
    .returning();

  console.log(`[JOB] Created generation job ${job.id} for user ${userId}`);
  
  // Start processing immediately (non-blocking)
  processGenerationJob(job.id).catch((error) => {
    console.error(`[JOB] Error processing job ${job.id}:`, error);
  });

  return job.id;
}

/**
 * Process a program generation job
 * Updates progress through different stages
 */
async function processGenerationJob(jobId: string): Promise<void> {
  try {
    // Update status to generating
    await updateJobStatus(jobId, "generating", 0);

    // Step 1 (0-30%): Prepare data and build prompts
    console.log(`[JOB] Step 1: Preparing data for job ${jobId}`);
    await updateJobProgress(jobId, 10);
    
    const [job] = await db
      .select()
      .from(programGenerationJobs)
      .where(eq(programGenerationJobs.id, jobId))
      .limit(1);

    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    const input = job.inputParams as WorkoutGenerationInput;
    const workoutData = input;
    
    await updateJobProgress(jobId, 20);
    
    let program: any;
    
    if (USE_AI_V3) {
      // Use V3 two-step process
      console.log(`[JOB] Using AI V3 (two-step process) for job ${jobId}`);
      
      const { generateWorkoutProgramComplete } = await import("./ai-service-v3");
      const { convertV3ToDeepSeekFormat } = await import("./ai-service-v3-adapter");
      
      // Build analysis context
      const analysisContext = {
        motivationType: workoutData.motivation_type || workoutData.main_goal || "fitness",
        trainingLevel: workoutData.training_level,
        specificSport: workoutData.specific_sport,
        age: workoutData.age,
        sex: workoutData.gender,
        bodyWeight: workoutData.weight_kg,
        height: workoutData.height_cm,
        sessionsPerWeek: workoutData.sessions_per_week,
        sessionDuration: workoutData.session_length_minutes,
      };
      
      // Get equipment list
      const equipmentList = workoutData.available_equipment || [];
      
      await updateJobProgress(jobId, 30);
      
      // Step 2 (30-70%): Call AI API (two steps: Analysis + Program)
      console.log(`[JOB] Step 2a: Analyzing user profile for job ${jobId}`);
      await updateJobProgress(jobId, 40);
      
      // Wrap AI API call in timeout
      const AI_TIMEOUT_MS = 6 * 60 * 1000; // 6 minutes timeout
      const v3Program = await Promise.race([
        generateWorkoutProgramComplete(analysisContext, equipmentList),
        new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error("AI API timeout: Generation took longer than 6 minutes"));
          }, AI_TIMEOUT_MS);
        })
      ]).catch(async (error) => {
        await updateJobProgress(jobId, 50);
        throw error;
      });
      
      // Convert V3 format to DeepSeek format for compatibility
      program = convertV3ToDeepSeekFormat(v3Program);
      
      await updateJobProgress(jobId, 70);
    } else {
      // Use existing V1/V2 process
      const systemPrompt = workoutGenerationService.getSystemPrompt();
      const userPrompt = workoutGenerationService.buildUserPrompt(workoutData);
      
      await updateJobProgress(jobId, 30);

      // Step 2 (30-70%): Call AI API
      console.log(`[JOB] Step 2: Calling AI API for job ${jobId}`);
      await updateJobProgress(jobId, 40);

      const extendedProfile = await workoutGenerationService.getExtendedProfileData(job.userId);
      
      await updateJobProgress(jobId, 50);

      // Wrap AI API call in timeout to prevent jobs from getting stuck
      const AI_TIMEOUT_MS = 6 * 60 * 1000; // 6 minutes timeout
      program = await Promise.race([
        generateWorkoutProgramWithVersionSwitch(
          systemPrompt,
          userPrompt,
          workoutData.session_length_minutes,
          extendedProfile || undefined
        ),
        new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error("AI API timeout: Generation took longer than 6 minutes"));
          }, AI_TIMEOUT_MS);
        })
      ]).catch(async (error) => {
        // Update progress before throwing to show we got to this point
        await updateJobProgress(jobId, 50);
        throw error;
      });
      
      await updateJobProgress(jobId, 70);
    }

    await updateJobProgress(jobId, 70);

    // Step 3 (70-90%): Validate and parse response
    console.log(`[JOB] Step 3: Validating program for job ${jobId}`);
    await updateJobProgress(jobId, 80);

    // Validation is done inside generateWorkoutProgramWithVersionSwitch
    // If we get here, validation passed

    await updateJobProgress(jobId, 90);

    // Step 4 (90-100%): Save program and cache
    console.log(`[JOB] Step 4: Saving program for job ${jobId}`);
    
    // Clear existing templates
    await storage.clearUserProgramTemplates(job.userId);
    
    await updateJobProgress(jobId, 95);

    // Save program templates
    await storage.createProgramTemplatesFromDeepSeek(job.userId, program);
    
    // Reset pass counter
    await storage.updateUserProfile(job.userId, { currentPassNumber: 1 });

    // Save to cache
    const cacheKey = workoutGenerationService.generateCacheKey(input);
    await workoutGenerationService.saveCachedProgram(cacheKey, input, program);

    await updateJobProgress(jobId, 100);

    // Mark as completed
    await db
      .update(programGenerationJobs)
      .set({
        status: "completed",
        progress: 100,
        resultData: program as any,
        updatedAt: new Date(),
      })
      .where(eq(programGenerationJobs.id, jobId));

    console.log(`[JOB] ✅ Completed job ${jobId}`);
  } catch (error: any) {
    console.error(`[JOB] ❌ Failed job ${jobId}:`, error);
    
    await db
      .update(programGenerationJobs)
      .set({
        status: "failed",
        errorMessage: error.message || "Unknown error",
        updatedAt: new Date(),
      })
      .where(eq(programGenerationJobs.id, jobId));
  }
}

/**
 * Update job status
 */
async function updateJobStatus(
  jobId: string,
  status: JobStatus,
  progress: number
): Promise<void> {
  await db
    .update(programGenerationJobs)
    .set({
      status,
      progress,
      updatedAt: new Date(),
    })
    .where(eq(programGenerationJobs.id, jobId));
}

/**
 * Update job progress
 */
async function updateJobProgress(jobId: string, progress: number): Promise<void> {
  await db
    .update(programGenerationJobs)
    .set({
      progress,
      updatedAt: new Date(),
    })
    .where(eq(programGenerationJobs.id, jobId));
}

/**
 * Get job status
 */
export async function getJobStatus(jobId: string): Promise<GenerationJob | null> {
  const [job] = await db
    .select()
    .from(programGenerationJobs)
    .where(eq(programGenerationJobs.id, jobId))
    .limit(1);

  if (!job) {
    return null;
  }

  return {
    id: job.id,
    userId: job.userId,
    status: job.status as JobStatus,
    progress: job.progress,
    inputParams: job.inputParams as WorkoutGenerationInput,
    resultData: job.resultData as any,
    errorMessage: job.errorMessage || undefined,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

/**
 * Clean up stuck jobs (jobs that have been in "generating" or "queued" status for too long)
 * This should be called periodically to prevent jobs from getting stuck forever
 */
export async function cleanupStuckJobs(maxAgeMinutes: number = 10): Promise<number> {
  const cutoffTime = new Date(Date.now() - maxAgeMinutes * 60 * 1000);
  
  const stuckJobs = await db
    .select()
    .from(programGenerationJobs)
    .where(
      and(
        sql`${programGenerationJobs.status} IN ('queued', 'generating')`,
        sql`${programGenerationJobs.updatedAt} < ${cutoffTime}`
      )
    );
  
  if (stuckJobs.length === 0) {
    return 0;
  }
  
  console.log(`[JOB CLEANUP] Found ${stuckJobs.length} stuck job(s), marking as failed`);
  
  for (const job of stuckJobs) {
    await db
      .update(programGenerationJobs)
      .set({
        status: "failed",
        errorMessage: `Job timed out after ${maxAgeMinutes} minutes without progress`,
        updatedAt: new Date(),
      })
      .where(eq(programGenerationJobs.id, job.id));
    
    console.log(`[JOB CLEANUP] Marked job ${job.id} as failed (stuck since ${job.updatedAt})`);
  }
  
  return stuckJobs.length;
}


