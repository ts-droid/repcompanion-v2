# RepCompanion

## Overview
RepCompanion is a Progressive Web App that provides a mobile-first, customizable fitness experience. Its core purpose is to offer personalized fitness training through AI-generated workout programs, integrate with Apple Health for user metrics, and enable detailed session tracking. The project aims to deliver a professional fitness app aesthetic, supporting personalized workout planning, equipment management across multiple gyms, a comprehensive 8-theme customization system, and a foundation for a freemium monetization model.

## User Preferences
- **Communication Style**: I prefer clear, concise, and direct explanations.
- **Coding Style**: I favor a structured approach with strong typing, clear separation of concerns, and robust validation.
- **Workflow Preferences**: I expect an iterative development process, with a focus on delivering secure, well-tested features. I appreciate comprehensive API documentation and examples.
- **Interaction Preferences**: Ask for confirmation before implementing significant architectural changes or altering core functionalities.
- **Working Preferences**:
    - Ensure all data mutations include ownership checks to prevent unauthorized access and modifications.
    - Implement Zod validation for all API inputs, providing meaningful error responses.
    - Prioritize security by validating resource ownership for all protected routes.
    - For development, ensure an easy way to test features without full authentication, such as a dev-user mode.
    - Maintain a dark/light theme system with customizable color schemes (8 theme options: magenta, purple, cyan, fire, forest, sunset, rose, slate), adhering to an iOS-inspired mobile-first UI.
    - All database operations should leverage Drizzle ORM.

## System Architecture
RepCompanion is built as a Progressive Web App (PWA) with a mobile-first design, featuring customizable themes with gradient-based color schemes inspired by professional fitness applications. Users can choose from 8 distinct themes that adapt to both light and dark modes.

### Tech Stack
- **Frontend**: React, Vite, TypeScript, TailwindCSS, Shadcn/UI
- **Backend**: Express, Node.js
- **Database**: PostgreSQL (Neon-backed Replit database)
- **Authentication**: Replit Auth with OIDC (Apple, Google, Email)
- **State Management**: TanStack Query v5
- **Routing**: Wouter
- **Validation**: Zod, Drizzle-Zod

### UI/UX Decisions
- **Theme System**: Comprehensive 8-theme customization system (magenta, purple, cyan, fire, forest, sunset, rose, slate) with full light/dark mode support. Each theme features gradient-based primary colors that apply to buttons, navigation, gauges (ActivityRecoveryGauges use theme colors), and all UI elements. Themes are:
  - Selected during onboarding (new step 6/7 before equipment selection)
  - Changeable anytime via Profile page ThemeSelector component
  - Persisted to user_profiles.theme column in database
  - Synced across sessions via localStorage + database
  - Applied via data-theme attribute on document root
  - Defined in index.css with CSS custom properties (--primary, --accent, --chart-* colors)
  - Automatically inherited by all shadcn/ui components
  iOS-inspired mobile-first interface with ThemeProvider context for global theme state management.
- **Components**: Utilizes Shadcn/UI for consistent design, Lucide React for icons.
- **User Flow**: Includes a multi-step onboarding process for user preferences and equipment setup.
- **Key Features**:
    - OAuth authentication (Apple, Google, Email).
    - Multi-gym support with equipment linked to specific gyms.
    - Gym editing: Clickable gym cards open edit dialog for updating gym name, location, and managing equipment (add/remove).
    - Training settings adjustment: Users can modify their training preferences (motivation, goals, schedule) via "Justera Träning" button on Profile page at any time.
    - AI-generated personalized workout programs based on user goals, schedule, and available equipment.
    - Robust workout session tracking with set-by-set logging, smart rest timers, and alternative exercise suggestions for missing equipment.
    - Equipment recognition via Roboflow AI (image recognition) and QR code scanning.
    - Foundational implementation for a freemium model including promotional content, affiliate tracking, and notification preferences.
    - **Personalized Training Tips & Contextual Advertising**: Smart notification system displays personalized training advice based on user profile (age, goals, sport, training level). Each tip category (Recovery, Nutrition, Hydration, Progression, Safety, Motivation) is linked to relevant promo placements for contextual advertising. Tips rotate daily with localStorage-based dismissal tracking. When a tip is shown, related affiliate products/ads are displayed beneath it (e.g., nutrition tips show protein powder ads, recovery tips show foam roller ads). See `AFFILIATE_SETUP_GUIDE.md` for complete documentation on setting up contextual advertising.

### System Design Choices
- **Security**: All protected routes enforce resource ownership checks (`userId` validation). Session cookies are environment-aware. Input validation is handled via Zod schemas with `.strict()` validation to reject unknown fields, returning 400 errors for invalid data. Immutable fields (userId, id, createdAt, updatedAt) are protected from updates through dedicated update schemas (e.g., `UpdateUserProfile` type).
- **Database Schema**: Key tables include `user_profiles`, `gyms`, `user_equipment`, `workout_sessions`, and `exercise_logs`, with careful consideration for relationships and constraints (e.g., `gymId` NOT NULL for `user_equipment`).
- **Development Mode**: A `/dev-onboarding` route allows testing features without full authentication, automatically creating a dev-user.
- **Monetization Foundation**: Includes schema and API endpoints for managing `promo_content`, `promo_impressions`, `affiliate_clicks`, `notification_preferences`, and `user_subscriptions`, supporting a free and premium model.
- **Training Settings**: Users can adjust training preferences at any time via `/adjust-training` route. PATCH `/api/profile` endpoint validates and updates only allowed fields (trainingGoals, goalStrength, goalVolume, goalEndurance, goalCardio, sessionsPerWeek, sessionDuration) using strict schema validation.
- **Weekly Program Generation Rate Limiting**: Prevents API abuse by limiting users to 5 program generations per week (Monday-Sunday). Implemented via:
  - `program_generations_this_week` and `week_start_date` columns in user_profiles table
  - GET `/api/profile/generation-limit` endpoint returns current count, remaining generations, and reset date
  - PATCH `/api/profile` with `forceRegenerate: true` triggers regeneration even without settings changes
  - Counter increments only after successful DeepSeek generation, with automatic Monday reset
  - Returns 429 error when limit exceeded, frontend displays countdown and reset date
  - AdjustTraining page shows "Genereringar kvar denna vecka: X/5" counter
  - "Generera nya pass" button always sends forceRegenerate=true to ensure fresh programs
- **1RM Tracking & Weight Suggestions**: Users can optionally input their 1RM (one-rep max) values for five core lifts (bench press, overhead press, deadlift, squat, lat pulldown) during onboarding or training adjustment. During workouts, ActiveSession displays 1RM-based weight suggestions calculated using the Epley formula with RIR adjustment (weight = oneRM / (1 + (targetReps + RIR) / 30), where RIR=2 by default). This ensures users train with ~2 reps left in reserve for safety and long-term progression. Weights are rounded to nearest 2.5kg (standard plate increment). Exercise name matching uses normalization (strips punctuation/parentheses) plus a comprehensive alias map (~50 variations) covering common compound lifts in Swedish and English. Falls back gracefully to AI suggestions when no 1RM match is found.
- **Personalized Training Tips System** (`client/src/lib/trainingTips.ts`): Generates context-aware training advice based on:
  - **Age-specific recovery**: 50+ users get tailored sleep/protein recommendations (7-8h, 1.6-2g/kg)
  - **Goal-based progression**: Different tips for strength (30%+), volume (30%+), endurance (30%+), cardio focus
  - **Motivation alignment**: Rehabilitation users see safety-first messaging vs general training advice
  - **Sport-specific guidance**: Tailored tips for users training for specific sports
  - **Tip rotation**: Daily reset of dismissed tips via localStorage, ensuring fresh content
  - **Contextual advertising**: Each tip links to `relatedPromoPlacement` key (e.g., "tip-nutrition", "tip-recovery") enabling relevant product/affiliate placement
- **Affiliate Integration Architecture**: Tips are connected to promotional placements through `relatedPromoPlacement` field. Dashboard renders PromoCard below active tip when placement content exists. Tracking includes impression logging (promo_impressions) and click tracking (affiliate_clicks) with full attribution. See `AFFILIATE_SETUP_GUIDE.md` for implementation details and best practices.
- **Exercise Video Library with Fuzzy Matching** (Strategy B): Comprehensive system for matching AI-generated exercise names to a curated catalog with YouTube instruction videos:
  - **Exercise Catalog**: 144 exercises (deduplicated from 155) in `exercises` table with Swedish names (name), English names (nameEn), and YouTube video URLs (32 with @DeltaBolic videos, 91 with YouTube search placeholders)
  - **English Name Prioritization**: System uses English names (nameEn) throughout for better AI matching consistency. Exercise-matcher.ts matches against nameEn, AI prompts use English names, frontend displays English names after program generation.
  - **Equipment-Based Filtering**: `filterExercisesByUserEquipment(userId, gymId)` pre-filters exercises based on user's gym-specific equipment before sending to AI, reducing token usage and improving matching accuracy. Multi-level fallback: gym-specific → aggregate equipment → bodyweight exercises.
  - **Smart Regeneration Detection**: PATCH `/api/profile` distinguishes major changes (goals, motivation, sessions/week, selectedGymId) that trigger AI regeneration from minor changes (sessionDuration). Generation limits enforced before profile updates, with automatic rollback on AI failure.
  - **Fuzzy Matching** (`server/exercise-matcher.ts`): Multi-tier matching system for AI-generated exercise names:
    1. Exact match: Normalized name comparison (English nameEn prioritized)
    2. Alias matching: ~50 common English/Swedish variations (e.g., "bench press" → "Bänkpress med skivstång")
    3. Levenshtein distance: Fuzzy matching with threshold=5 for typos/variations
    4. serializeExercise() helper ensures nameEn is never undefined (falls back to name || 'Unknown Exercise')
  - **Unmapped Exercise Logging**: Exercises that don't match catalog are logged to `unmapped_exercises` table with occurrence count for admin review
  - **Admin Endpoint**: GET `/api/admin/unmapped-exercises` returns frequently unmapped exercises sorted by count
  - **Video Integration**: Videos play in VideoPlayerDialog modal with adaptive aspect ratios (16:9 for regular, 9:16 for shorts), using youtube-nocookie.com for privacy. Displays clickable PlayCircle icon next to exercise names when YouTube video exists.
  - **Exercise Export**: GET `/api/exercises/export` endpoint generates downloadable CSV (repcompanion-ovningar-YYYY-MM-DD.csv) with all exercises, proper CSV escaping, and Swedish locale sorting. Accessible via "Exportera Övningar" button on Profile page.
  - **Seeding**: Run `tsx server/seed-exercises.ts` to populate exercise catalog from JSON

## External Dependencies
- **Replit Auth**: For OAuth authentication (Apple, Google, Email).
- **Neon**: Provides the PostgreSQL database infrastructure.
- **Roboflow AI**: Used for equipment recognition from images (`/api/equipment/recognize` endpoint), specifically with the FitFuel model. Requires `ROBOFLOW_API_KEY`.
- **DeepSeek API**: Utilized for generating AI workout programs and suggesting alternative exercises.
- **Apple Health Kit**: Planned integration for user metrics.
- **html5-qrcode**: For QR code scanning capabilities.
- **Firebase Cloud Messaging**: Planned for push notifications.
- **Stripe**: Planned for premium subscription management.