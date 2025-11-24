# RepCompanion

## Overview
RepCompanion is a Progressive Web App (PWA) providing a mobile-first, customizable fitness experience. It offers AI-generated personalized workout programs, integrates with Apple Health via Vital API for metrics, and enables detailed session tracking. Features include comprehensive workout statistics with detailed progress graphs showing strength development, volume tracking, exercise performance metrics, and personalized training tips. The project aims for a professional aesthetic, supporting personalized planning, multi-gym equipment management, an 8-theme customization system with dynamic gradient-colored logos, and a freemium monetization foundation. The vision is to be a leading fitness application through AI-driven personalization and an engaging, customizable interface.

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
    - Maintain a dark/light theme system with customizable color schemes (8 theme options with gradient colors: main (cyan-green), forest (green), purple (purple-blue), ocean (light blue), sunset (amber-orange), slate (gray-blue), crimson (red-burgundy), pink (magenta-pink)), adhering to an iOS-inspired mobile-first UI.
    - All database operations should leverage Drizzle ORM.

## System Architecture
RepCompanion is a PWA with a mobile-first, gradient-based UI, offering 8 customizable themes with dynamic gradient-colored logos for light/dark modes.

### Tech Stack
- **Frontend**: React, Vite, TypeScript, TailwindCSS, Shadcn/UI, Recharts (for graphs)
- **Backend**: Express, Node.js
- **Database**: PostgreSQL
- **Authentication**: Replit Auth with OIDC
- **State Management**: TanStack Query v5
- **Routing**: Wouter
- **Validation**: Zod, Drizzle-Zod

### UI/UX Decisions
- **Landing Page**: Professional marketing page with hero, features, and CTA sections, always displaying "main" theme logo.
- **Theme System**: 8 gradient-based themes (main, forest, purple, ocean, sunset, slate, crimson, pink) with light/dark mode support and dynamic logo switching, persisted via database. Default theme is "main" (cyan-green gradient).
- **Dynamic Logo System**: Logo components automatically adapt to user's selected theme, with both icon and text variants stored in `attached_assets/logos/` with theme-specific gradient colors.
- **Components**: Shadcn/UI for consistency, Lucide React for icons.
- **User Flow**: Multi-step onboarding, authenticated user redirection based on profile completion.
- **Key Features**: OAuth, multi-gym support, AI-generated programs, workout session tracking, equipment recognition (Roboflow AI/QR), freemium foundation.
- **AI Program Generation Timeout System**: Robust error handling with multi-stage user feedback (60s notification, 120s cancel, 5min auto-timeout) and `AbortController` integration.
- **Flexible Workout Session Editing**: During active sessions, users can adjust sets/reps/weight with smart bulk-update functionality and AI-driven weight suggestions.
- **Resume Session Functionality**: Seamless session resumption after interruption, accurately restoring exercise and set progression based on template order and logged data.
- **Strict Workout Completion Validation**: Sessions require all planned exercises and sets to be completed before marking as finished, with clear UI feedback for missing items.
- **1RM Tracking & Weight Suggestions**: Optional 1RM tracking and 1RM-based weight suggestions using Epley formula with RIR adjustment.
- **Personalized Training Tips System**: Context-aware advice linked to promotional content for contextual advertising.
- **Exercise Video Library with Fuzzy Matching**: Matches AI-generated exercise names to a curated catalog with YouTube instruction videos using exact, alias, and Levenshtein distance matching.
- **Automatic Pass Progression System**: AI-generated programs consist of 4 workout passes (A→B→C→D→A cycle). System automatically tracks current pass via `currentPassNumber` in user profile, increments on session completion, and wraps back to Pass 1 after completing Pass 4. Dashboard CTA displays next pass name. Programs tab shows cycle overview with pass indicator. Known limitations: Manual template reordering may cause drift; system optimized for standard usage patterns.
- **Versioned AI Prompt System (V1/V2)**: Two parallel AI generation systems with safe rollback capability via environment variable:
  - **V1 (default)**: Current stable system using GPT-5 with fallback to DeepSeek, detailed JSON structure with warmup/cooldown blocks
  - **V2 (experimental)**: Ultrafast generation (900 tokens, 25s timeout) with auto-1RM estimation based on age/sex/bodyWeight/trainingLevel, simplified JSON structure (no warmup/cooldown blocks), includes bodyFat% and muscleMass% in context
  - **Switching**: Set `AI_PROMPT_VERSION=v2` environment variable and restart workflow to enable V2, remove variable or set to `v1` to rollback
  - **Automatic 1RM Estimation in V2**: When 1RM values are missing, AI auto-generates realistic estimates using gender-adjusted strength tables (women: 55-70% of male), age adjustments (40-59 years: -5 to -15%, 60+ years: -10 to -25%), and training level multipliers (beginner: 0.6-0.8x bodyweight for press, intermediate: 0.8-1.2x, advanced: 1.2-1.5x)
  - **Production Safety**: V2→V1 conversion includes inline schema validation (deepSeekWorkoutProgramSchema.parse) ensuring all generated programs are storage-compliant
  - **Testing V2**: Run regression test with `tsx server/test-v2-conversion.ts` to verify schema compliance before production use
- **Progress & Statistics System**: Comprehensive workout analytics with Recharts visualization:
  - **Total Statistics**: Sessions completed, total volume lifted, unique exercises, average session duration
  - **Weekly Trend**: Line chart showing sessions per week over 12-week period
  - **Top Exercises**: Bar chart and pie chart showing most-performed exercises by volume
  - **Strength Progress**: Individual line charts tracking weight progression for compound lifts (Squat, Bench Press, Deadlift, etc.)
  - **Route**: `/api/stats/progress` returns aggregated data; `/progress` page displays all graphs and analytics
  - **Mobile Responsiveness**: All pages use ResponsiveContainer with proper overflow handling to prevent horizontal scrolling
- **Vital API Workout Sync**: Auto-syncs completed workouts to Apple Health, Google Fit, and other connected platforms:
  - On session completion, VitalService.syncWorkoutToVital() calculates active_minutes and calories_burned
  - Metrics stored in health_metrics table and synced via Vital webhooks
  - Activity ring shows 100% when workout synced successfully
  - Non-blocking: Sync failures don't prevent session completion

### System Design Choices
- **Security**: Protected routes with `userId` validation, Zod schema input validation.
- **Database Schema**: Key tables for `user_profiles`, `gyms`, `user_equipment`, `workout_sessions`, `exercise_logs`.
- **Development Mode**: `/dev-onboarding` route for testing features.
- **Monetization Foundation**: Schema and API for promotional content, subscriptions.
- **Training Settings**: User-adjustable preferences via dedicated route and API.
- **Weekly Program Generation Rate Limiting**: 5 generations/week limit, tracked in DB.
- **Equipment Filtering**: Warmup page now filters equipment by selected gym (not all user equipment).
- **Gym Deletion**: Backend auto-selects next gym when current gym is deleted (no frontend PATCH needed).
- **EditProgram Exercise Management**: Users can remove exercises from templates with a delete button (×), with automatic re-indexing and proper state management. Users can also add new exercises via "Lägg till övning" button with smart filtering based on template's muscle focus and searchable exercise list.

## External Dependencies
- **Replit Auth**: OAuth authentication.
- **Neon**: PostgreSQL database.
- **Roboflow AI**: Equipment recognition.
- **DeepSeek API**: AI workout generation and exercise suggestions.
- **Vital API (Junction)**: Multi-platform health data aggregation (Apple Health, Google Fit, Fitbit, Oura, WHOOP, Garmin, Samsung Health).
- **html5-qrcode**: QR code scanning.
- **Recharts**: Data visualization and charts for progress statistics.
- **Firebase Cloud Messaging**: (Planned) Push notifications.
- **Stripe**: (Planned) Premium subscription management.
