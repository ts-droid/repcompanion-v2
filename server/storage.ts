import { 
  type User, 
  type UpsertUser,
  type UserProfile,
  type InsertUserProfile,
  type Gym,
  type InsertGym,
  type UserEquipment,
  type InsertUserEquipment,
  type WorkoutSession,
  type InsertWorkoutSession,
  type ExerciseLog,
  type InsertExerciseLog,
  users,
  userProfiles,
  gyms,
  userEquipment,
  workoutSessions,
  exerciseLogs,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User operations (required by Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // User profile operations
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  upsertUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  
  // Gym operations
  createGym(gym: InsertGym): Promise<Gym>;
  getGym(id: string): Promise<Gym | undefined>;
  getUserGyms(userId: string): Promise<Gym[]>;
  getActiveGym(userId: string): Promise<Gym | undefined>;
  setActiveGym(userId: string, gymId: string): Promise<void>;
  deleteGym(id: string, userId: string): Promise<void>;
  
  // Equipment operations
  getUserEquipment(userId: string): Promise<UserEquipment[]>;
  getGymEquipment(gymId: string): Promise<UserEquipment[]>;
  upsertEquipment(equipment: InsertUserEquipment): Promise<UserEquipment>;
  deleteEquipment(id: string): Promise<void>;
  
  // Workout session operations
  createWorkoutSession(session: InsertWorkoutSession): Promise<WorkoutSession>;
  getWorkoutSession(id: string): Promise<WorkoutSession | undefined>;
  completeWorkoutSession(id: string, movergyScore?: number): Promise<void>;
  getUserWorkoutSessions(userId: string, limit?: number): Promise<WorkoutSession[]>;
  
  // Exercise log operations
  getExerciseLog(id: string): Promise<ExerciseLog | undefined>;
  createExerciseLog(log: InsertExerciseLog): Promise<ExerciseLog>;
  updateExerciseLog(id: string, data: Partial<InsertExerciseLog>): Promise<void>;
  getSessionExerciseLogs(sessionId: string): Promise<ExerciseLog[]>;
}

export class DatabaseStorage implements IStorage {
  // ========== User operations ==========
  
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // ========== User profile operations ==========
  
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId));
    return profile;
  }

  async upsertUserProfile(profileData: InsertUserProfile): Promise<UserProfile> {
    const [profile] = await db
      .insert(userProfiles)
      .values(profileData)
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          ...profileData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return profile;
  }

  // ========== Gym operations ==========
  
  async createGym(gymData: InsertGym): Promise<Gym> {
    const [gym] = await db
      .insert(gyms)
      .values(gymData)
      .returning();
    return gym;
  }

  async getGym(id: string): Promise<Gym | undefined> {
    const [gym] = await db
      .select()
      .from(gyms)
      .where(eq(gyms.id, id));
    return gym;
  }

  async getUserGyms(userId: string): Promise<Gym[]> {
    return await db
      .select()
      .from(gyms)
      .where(eq(gyms.userId, userId))
      .orderBy(desc(gyms.createdAt));
  }

  async getActiveGym(userId: string): Promise<Gym | undefined> {
    const [activeGym] = await db
      .select()
      .from(gyms)
      .where(and(eq(gyms.userId, userId), eq(gyms.isActive, true)));
    return activeGym;
  }

  async setActiveGym(userId: string, gymId: string): Promise<void> {
    const targetGym = await this.getGym(gymId);
    if (!targetGym || targetGym.userId !== userId) {
      throw new Error("Gym not found or access denied");
    }

    await db
      .update(gyms)
      .set({ isActive: false })
      .where(eq(gyms.userId, userId));
    
    await db
      .update(gyms)
      .set({ isActive: true })
      .where(and(eq(gyms.id, gymId), eq(gyms.userId, userId)));
  }

  async deleteGym(id: string, userId: string): Promise<void> {
    const gym = await this.getGym(id);
    if (!gym || gym.userId !== userId) {
      throw new Error("Gym not found or access denied");
    }
    await db.delete(gyms).where(and(eq(gyms.id, id), eq(gyms.userId, userId)));
  }

  // ========== Equipment operations ==========
  
  async getUserEquipment(userId: string): Promise<UserEquipment[]> {
    return await db
      .select()
      .from(userEquipment)
      .where(eq(userEquipment.userId, userId));
  }

  async getGymEquipment(gymId: string): Promise<UserEquipment[]> {
    return await db
      .select()
      .from(userEquipment)
      .where(eq(userEquipment.gymId, gymId));
  }

  async getEquipmentById(id: string): Promise<UserEquipment | undefined> {
    const [equipment] = await db
      .select()
      .from(userEquipment)
      .where(eq(userEquipment.id, id));
    return equipment;
  }

  async upsertEquipment(equipmentData: InsertUserEquipment): Promise<UserEquipment> {
    const [equipment] = await db
      .insert(userEquipment)
      .values(equipmentData)
      .onConflictDoUpdate({
        target: [userEquipment.gymId, userEquipment.equipmentName],
        set: { available: equipmentData.available ?? true },
      })
      .returning();
    return equipment;
  }

  async deleteEquipment(id: string): Promise<void> {
    await db.delete(userEquipment).where(eq(userEquipment.id, id));
  }

  // ========== Workout session operations ==========
  
  async createWorkoutSession(sessionData: InsertWorkoutSession): Promise<WorkoutSession> {
    const [session] = await db
      .insert(workoutSessions)
      .values(sessionData)
      .returning();
    return session;
  }

  async getWorkoutSession(id: string): Promise<WorkoutSession | undefined> {
    const [session] = await db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.id, id));
    return session;
  }

  async completeWorkoutSession(id: string, movergyScore?: number): Promise<void> {
    await db
      .update(workoutSessions)
      .set({ 
        completedAt: new Date(),
        movergyScore,
      })
      .where(eq(workoutSessions.id, id));
  }

  async getUserWorkoutSessions(userId: string, limit: number = 50): Promise<WorkoutSession[]> {
    return await db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.userId, userId))
      .orderBy(desc(workoutSessions.startedAt))
      .limit(limit);
  }

  // ========== Exercise log operations ==========
  
  async getExerciseLog(id: string): Promise<ExerciseLog | undefined> {
    const [log] = await db
      .select()
      .from(exerciseLogs)
      .where(eq(exerciseLogs.id, id));
    return log;
  }
  
  async createExerciseLog(logData: InsertExerciseLog): Promise<ExerciseLog> {
    const [log] = await db
      .insert(exerciseLogs)
      .values(logData)
      .returning();
    return log;
  }

  async updateExerciseLog(id: string, data: Partial<InsertExerciseLog>): Promise<void> {
    await db
      .update(exerciseLogs)
      .set(data)
      .where(eq(exerciseLogs.id, id));
  }

  async getSessionExerciseLogs(sessionId: string): Promise<ExerciseLog[]> {
    return await db
      .select()
      .from(exerciseLogs)
      .where(eq(exerciseLogs.workoutSessionId, sessionId))
      .orderBy(exerciseLogs.exerciseKey, exerciseLogs.setNumber);
  }
}

export const storage = new DatabaseStorage();
