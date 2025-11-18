import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, index, jsonb, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ========== AUTH TABLES (Required by Replit Auth) ==========

// Session storage table - mandatory for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// User storage table - mandatory for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// ========== FITNESS APP TABLES ==========

// User profiles - extended fitness information
export const userProfiles = pgTable("user_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  
  // Physical metrics
  age: integer("age"),
  sex: varchar("sex", { length: 20 }),
  bodyWeight: integer("body_weight"),
  height: integer("height"),
  bodyFatPercent: integer("body_fat_percent"),
  muscleMassPercent: integer("muscle_mass_percent"),
  
  // Strength benchmarks (1RM in kg)
  oneRmBench: integer("one_rm_bench"),
  oneRmOhp: integer("one_rm_ohp"),
  oneRmDeadlift: integer("one_rm_deadlift"),
  oneRmSquat: integer("one_rm_squat"),
  oneRmLatpull: integer("one_rm_latpull"),
  
  // Training preferences
  motivationType: varchar("motivation_type", { length: 50 }),
  trainingGoals: varchar("training_goals", { length: 50 }),
  trainingLevel: varchar("training_level", { length: 20 }),
  specificSport: varchar("specific_sport", { length: 100 }),
  goalStrength: integer("goal_strength").default(50),
  goalVolume: integer("goal_volume").default(50),
  goalEndurance: integer("goal_endurance").default(50),
  goalCardio: integer("goal_cardio").default(50),
  
  sessionsPerWeek: integer("sessions_per_week").default(3),
  sessionDuration: integer("session_duration").default(60),
  restTime: integer("rest_time").default(60),
  
  // UI preferences
  theme: varchar("theme", { length: 20 }).default("cyan"),
  
  // Onboarding tracking
  onboardingCompleted: boolean("onboarding_completed").default(false),
  appleHealthConnected: boolean("apple_health_connected").default(false),
  equipmentRegistered: boolean("equipment_registered").default(false),
  
  // AI program (deprecated - keeping for backward compatibility)
  hasAiProgram: boolean("has_ai_program").default(false),
  aiProgramData: jsonb("ai_program_data"),
  
  // Selected gym
  selectedGymId: varchar("selected_gym_id").references(() => gyms.id, { onDelete: "set null" }),
  
  // Program tracking
  lastCompletedTemplateId: varchar("last_completed_template_id"),
  lastSessionType: varchar("last_session_type", { length: 10 }),
  
  // Program generation rate limiting (max 5 per week)
  programGenerationsThisWeek: integer("program_generations_this_week").default(0),
  weekStartDate: timestamp("week_start_date"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Gyms - user's gym locations
export const gyms = pgTable("gyms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 200 }).notNull(),
  location: varchar("location", { length: 300 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Equipment available at user's gym
export const userEquipment = pgTable("user_equipment", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  gymId: varchar("gym_id").notNull().references(() => gyms.id, { onDelete: "cascade" }),
  equipmentType: varchar("equipment_type", { length: 100 }).notNull(),
  equipmentName: varchar("equipment_name", { length: 200 }).notNull(),
  available: boolean("available").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userEquipmentUnique: unique().on(table.gymId, table.equipmentName),
}));

// Gym programs - AI-generated workout programs per gym
export const gymPrograms = pgTable("gym_programs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  gymId: varchar("gym_id").notNull().references(() => gyms.id, { onDelete: "cascade" }),
  programData: jsonb("program_data").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userGymUnique: unique().on(table.userId, table.gymId),
}));

// Workout sessions - tracks each training day
export const workoutSessions = pgTable("workout_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  templateId: varchar("template_id").references(() => programTemplates.id, { onDelete: "set null" }),
  sessionType: varchar("session_type", { length: 10 }).notNull(),
  sessionName: varchar("session_name", { length: 200 }),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
  movergyScore: integer("movergy_score"),
});

// Exercise logs - tracks weight and reps for each exercise
export const exerciseLogs = pgTable("exercise_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workoutSessionId: varchar("workout_session_id").notNull().references(() => workoutSessions.id, { onDelete: "cascade" }),
  exerciseKey: varchar("exercise_key", { length: 50 }).notNull(),
  exerciseTitle: text("exercise_title").notNull(),
  setNumber: integer("set_number").notNull(),
  weight: integer("weight"),
  reps: integer("reps"),
  completed: boolean("completed").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Program templates - weekly workout passes (Pass A, B, C, etc.)
export const programTemplates = pgTable("program_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  templateName: varchar("template_name", { length: 100 }).notNull(),
  dayOfWeek: integer("day_of_week"), // 1=Monday, 2=Tuesday, ..., 7=Sunday
  estimatedDurationMinutes: integer("estimated_duration_minutes"), // AI's calculated session duration
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Program template exercises - normalized exercise data per program
export const programTemplateExercises = pgTable("program_template_exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  templateId: varchar("template_id").notNull().references(() => programTemplates.id, { onDelete: "cascade" }),
  exerciseKey: varchar("exercise_key", { length: 50 }).notNull(),
  exerciseName: varchar("exercise_name", { length: 200 }).notNull(),
  orderIndex: integer("order_index").notNull(),
  targetSets: integer("target_sets").notNull(),
  targetReps: varchar("target_reps", { length: 50 }).notNull(), // Increased from 20 to support longer strings like "5 x 20 sek intervaller"
  targetWeight: integer("target_weight"),
  requiredEquipment: text("required_equipment").array(),
  muscles: text("muscles").array(),
  notes: text("notes"),
});

// Exercise stats - tracks weight history and performance for smart suggestions
export const exerciseStats = pgTable("exercise_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  exerciseKey: varchar("exercise_key", { length: 50 }).notNull(),
  exerciseName: varchar("exercise_name", { length: 200 }).notNull(),
  muscles: text("muscles").array(),
  avgWeight: integer("avg_weight"),
  maxWeight: integer("max_weight"),
  lastWeight: integer("last_weight"),
  totalVolume: integer("total_volume").default(0),
  totalSets: integer("total_sets").default(0),
  totalSessions: integer("total_sessions").default(0),
  recentWeights: jsonb("recent_weights"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userExerciseUnique: unique().on(table.userId, table.exerciseKey),
}));

// ========== EXERCISE & EQUIPMENT CATALOG ==========

// Exercise catalog - master list of all exercises with metadata
export const exercises = pgTable("exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull().unique(),
  nameEn: varchar("name_en", { length: 200 }),
  description: text("description"),
  category: varchar("category", { length: 50 }).notNull(),
  difficulty: varchar("difficulty", { length: 20 }).notNull(),
  primaryMuscles: text("primary_muscles").array().notNull(),
  secondaryMuscles: text("secondary_muscles").array(),
  requiredEquipment: text("required_equipment").array().notNull(),
  movementPattern: varchar("movement_pattern", { length: 50 }),
  isCompound: boolean("is_compound").default(false).notNull(),
  youtubeUrl: text("youtube_url"),
  videoType: varchar("video_type", { length: 20 }),
  instructions: text("instructions"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Unmapped exercises - tracks AI-generated exercises not found in catalog
export const unmappedExercises = pgTable("unmapped_exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  aiName: varchar("ai_name", { length: 200 }).notNull().unique(),
  suggestedMatch: varchar("suggested_match", { length: 200 }),
  count: integer("count").default(1).notNull(),
  firstSeen: timestamp("first_seen").defaultNow().notNull(),
  lastSeen: timestamp("last_seen").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Equipment catalog - master list of all equipment types
export const equipmentCatalog = pgTable("equipment_catalog", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull().unique(),
  nameEn: varchar("name_en", { length: 200 }),
  category: varchar("category", { length: 50 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ========== MONETIZATION TABLES ==========

// Promo content - stores ad/affiliate campaigns
export const promoContent = pgTable("promo_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: varchar("type", { length: 50 }).notNull(),
  placement: varchar("placement", { length: 50 }).notNull(),
  title: varchar("title", { length: 200 }),
  description: text("description"),
  ctaText: varchar("cta_text", { length: 100 }),
  ctaUrl: text("cta_url"),
  partnerName: varchar("partner_name", { length: 100 }),
  imageUrl: text("image_url"),
  targetingRules: jsonb("targeting_rules"),
  isActive: boolean("is_active").default(true).notNull(),
  frequencyCapHours: integer("frequency_cap_hours").default(24),
  createdAt: timestamp("created_at").defaultNow(),
});

// Promo impressions - tracks when ads are shown
export const promoImpressions = pgTable("promo_impressions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  promoId: varchar("promo_id").notNull().references(() => promoContent.id, { onDelete: "cascade" }),
  placement: varchar("placement", { length: 50 }).notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Affiliate clicks - tracks when users click affiliate links
export const affiliateClicks = pgTable("affiliate_clicks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  promoId: varchar("promo_id").notNull().references(() => promoContent.id, { onDelete: "cascade" }),
  clickedUrl: text("clicked_url").notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ========== NOTIFICATION TABLES ==========

// Notification preferences - user notification settings
export const notificationPreferences = pgTable("notification_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  pushEnabled: boolean("push_enabled").default(false).notNull(),
  emailEnabled: boolean("email_enabled").default(true).notNull(),
  workoutReminders: boolean("workout_reminders").default(true).notNull(),
  motivationalQuotes: boolean("motivational_quotes").default(true).notNull(),
  affiliateOffers: boolean("affiliate_offers").default(false).notNull(),
  pushToken: text("push_token"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Notification schedule - scheduled notifications
export const notificationSchedule = pgTable("notification_schedule", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 50 }).notNull(),
  scheduledFor: timestamp("scheduled_for").notNull(),
  sent: boolean("sent").default(false).notNull(),
  sentAt: timestamp("sent_at"),
  title: varchar("title", { length: 200 }),
  body: text("body"),
  data: jsonb("data"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ========== SUBSCRIPTION TABLES ==========

// User subscriptions - premium subscription status
export const userSubscriptions = pgTable("user_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  status: varchar("status", { length: 50 }).notNull().default("free"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 200 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 200 }),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ========== SCHEMA EXPORTS ==========

export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  motivationType: z.enum(["fitness", "viktminskning", "rehabilitering", "hälsa_livsstil", "sport"]).optional(),
  trainingLevel: z.enum(["nybörjare", "van", "mycket_van", "elit"]).optional(),
});

export const updateUserProfileSchema = z.object({
  theme: z.enum(["magenta", "purple", "cyan", "fire", "forest", "sunset", "rose", "slate"]).optional(),
  motivationType: z.enum(["fitness", "viktminskning", "rehabilitering", "hälsa_livsstil", "sport"]).optional(),
  trainingGoals: z.string().optional(),
  trainingLevel: z.enum(["nybörjare", "van", "mycket_van", "elit"]).optional(),
  specificSport: z.string().nullable().optional(),
  goalStrength: z.number().min(0).max(100).optional(),
  goalVolume: z.number().min(0).max(100).optional(),
  goalEndurance: z.number().min(0).max(100).optional(),
  goalCardio: z.number().min(0).max(100).optional(),
  sessionsPerWeek: z.number().min(1).max(7).optional(),
  sessionDuration: z.number().min(15).max(180).optional(),
  oneRmBench: z.number().min(0).optional(),
  oneRmOhp: z.number().min(0).optional(),
  oneRmDeadlift: z.number().min(0).optional(),
  oneRmSquat: z.number().min(0).optional(),
  oneRmLatpull: z.number().min(0).optional(),
  selectedGymId: z.string().nullable().optional(), // Allow clearing/updating selected gym
  forceRegenerate: z.boolean().optional(), // Force program regeneration even if settings unchanged
}).strict();

export const insertGymSchema = createInsertSchema(gyms).omit({
  id: true,
  createdAt: true,
});

export const updateGymSchema = z.object({
  name: z.string().min(1, "Gymnamn krävs"),
  location: z.string().optional(),
});

export const insertEquipmentSchema = createInsertSchema(userEquipment).omit({
  id: true,
  createdAt: true,
});

export const insertGymProgramSchema = createInsertSchema(gymPrograms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkoutSessionSchema = createInsertSchema(workoutSessions).omit({
  id: true,
  startedAt: true,
});

export const insertExerciseLogSchema = createInsertSchema(exerciseLogs).omit({
  id: true,
  createdAt: true,
});

export const updateExerciseLogSchema = insertExerciseLogSchema.omit({
  workoutSessionId: true,
}).partial();

export const insertPromoContentSchema = createInsertSchema(promoContent).omit({
  id: true,
  createdAt: true,
});

export const insertPromoImpressionSchema = createInsertSchema(promoImpressions).omit({
  id: true,
  createdAt: true,
});

export const insertAffiliateClickSchema = createInsertSchema(affiliateClicks).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationPreferencesSchema = createInsertSchema(notificationPreferences).omit({
  id: true,
  updatedAt: true,
});

export const updateNotificationPreferencesSchema = insertNotificationPreferencesSchema.partial().omit({
  userId: true,
});

export const insertNotificationScheduleSchema = createInsertSchema(notificationSchedule).omit({
  id: true,
  createdAt: true,
});

export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProgramTemplateSchema = createInsertSchema(programTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProgramTemplateExerciseSchema = createInsertSchema(programTemplateExercises).omit({
  id: true,
});

export const insertExerciseStatsSchema = createInsertSchema(exerciseStats).omit({
  id: true,
  updatedAt: true,
});

export const insertExerciseSchema = createInsertSchema(exercises).omit({
  id: true,
  createdAt: true,
});

export const insertEquipmentCatalogSchema = createInsertSchema(equipmentCatalog).omit({
  id: true,
  createdAt: true,
});

export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;

export type Gym = typeof gyms.$inferSelect;
export type InsertGym = z.infer<typeof insertGymSchema>;

export type UserEquipment = typeof userEquipment.$inferSelect;
export type InsertUserEquipment = z.infer<typeof insertEquipmentSchema>;

export type GymProgram = typeof gymPrograms.$inferSelect;
export type InsertGymProgram = z.infer<typeof insertGymProgramSchema>;

export type WorkoutSession = typeof workoutSessions.$inferSelect;
export type InsertWorkoutSession = z.infer<typeof insertWorkoutSessionSchema>;

export type ExerciseLog = typeof exerciseLogs.$inferSelect;
export type InsertExerciseLog = z.infer<typeof insertExerciseLogSchema>;
export type UpdateExerciseLog = z.infer<typeof updateExerciseLogSchema>;

export type PromoContent = typeof promoContent.$inferSelect;
export type InsertPromoContent = z.infer<typeof insertPromoContentSchema>;

export type PromoImpression = typeof promoImpressions.$inferSelect;
export type InsertPromoImpression = z.infer<typeof insertPromoImpressionSchema>;

export type AffiliateClick = typeof affiliateClicks.$inferSelect;
export type InsertAffiliateClick = z.infer<typeof insertAffiliateClickSchema>;

export type NotificationPreferences = typeof notificationPreferences.$inferSelect;
export type InsertNotificationPreferences = z.infer<typeof insertNotificationPreferencesSchema>;
export type UpdateNotificationPreferences = z.infer<typeof updateNotificationPreferencesSchema>;

export type NotificationSchedule = typeof notificationSchedule.$inferSelect;
export type InsertNotificationSchedule = z.infer<typeof insertNotificationScheduleSchema>;

export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;

export type ProgramTemplate = typeof programTemplates.$inferSelect;
export type InsertProgramTemplate = z.infer<typeof insertProgramTemplateSchema>;

export type ProgramTemplateExercise = typeof programTemplateExercises.$inferSelect;
export type InsertProgramTemplateExercise = z.infer<typeof insertProgramTemplateExerciseSchema>;

export type ExerciseStats = typeof exerciseStats.$inferSelect;
export type InsertExerciseStats = z.infer<typeof insertExerciseStatsSchema>;

export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = z.infer<typeof insertExerciseSchema>;

export type EquipmentCatalog = typeof equipmentCatalog.$inferSelect;
export type InsertEquipmentCatalog = z.infer<typeof insertEquipmentCatalogSchema>;

// AI Alternative Exercise Suggestion
export const suggestAlternativeRequestSchema = z.object({
  originalExercise: z.object({
    title: z.string(),
    muscleGroups: z.array(z.string()).optional(),
    equipment: z.array(z.string()).optional(),
  }),
  targetMuscleGroups: z.array(z.string()),
  availableEquipment: z.array(z.object({
    equipmentName: z.string(),
  })),
});

export const alternativeExerciseSchema = z.object({
  title: z.string(),
  muscleGroups: z.array(z.string()),
  equipment: z.array(z.string()),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  description: z.string(),
});

export const suggestAlternativeResponseSchema = z.object({
  alternatives: z.array(alternativeExerciseSchema).length(3),
});

export type SuggestAlternativeRequest = z.infer<typeof suggestAlternativeRequestSchema>;
export type AlternativeExercise = z.infer<typeof alternativeExerciseSchema>;
export type SuggestAlternativeResponse = z.infer<typeof suggestAlternativeResponseSchema>;

// Program generation request schema
export const generateProgramRequestSchema = z.object({
  force: z.boolean().optional(),
}).strict();

export type GenerateProgramRequest = z.infer<typeof generateProgramRequestSchema>;

// Promo tracking schemas
export const trackPromoImpressionSchema = z.object({
  placement: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
});

export const trackAffiliateClickSchema = z.object({
  metadata: z.record(z.unknown()).optional(),
});

export const promoIdParamSchema = z.object({
  id: z.string().min(1),
});

export const promoPlacementParamSchema = z.object({
  placement: z.string().min(1),
});

export type TrackPromoImpression = z.infer<typeof trackPromoImpressionSchema>;
export type TrackAffiliateClick = z.infer<typeof trackAffiliateClickSchema>;
export type PromoIdParam = z.infer<typeof promoIdParamSchema>;
export type PromoPlacementParam = z.infer<typeof promoPlacementParamSchema>;
