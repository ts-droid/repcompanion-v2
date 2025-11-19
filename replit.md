# RepCompanion

## Overview
RepCompanion is a Progressive Web App designed to provide a mobile-first, customizable fitness experience. Its primary purpose is to offer personalized fitness training through AI-generated workout programs, integrate with Apple Health for user metrics, and enable detailed session tracking. The project aims to deliver a professional fitness app aesthetic, supporting personalized workout planning, equipment management across multiple gyms, a comprehensive 8-theme customization system, and a foundation for a freemium monetization model. The business vision is to create a leading fitness application that empowers users with AI-driven personalization and a highly engaging, customizable interface.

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
- **Database**: PostgreSQL
- **Authentication**: Replit Auth with OIDC
- **State Management**: TanStack Query v5
- **Routing**: Wouter
- **Validation**: Zod, Drizzle-Zod

### UI/UX Decisions
- **Landing Page**: Professional marketing page with hero section, features showcase, and CTA sections:
    - **Hero Section**: Gradient background with primary color, app logo, headline ("Din AI-drivna träningspartner"), description, dual CTA buttons ("Kom igång gratis" + "Läs mer"), and stats grid (AI Personalisering, 24/7 Tillgänglig, ∞ Variationer)
    - **Features Section**: 6 feature cards showcasing: AI-generated programs, goal-based training, multi-gym support, progress tracking, health integration, and smart bulk updates
    - **CTA Section**: Final call-to-action encouraging users to start their fitness journey
    - **Footer**: Copyright notice and links to terms, privacy, and support
    - **All interactive elements include data-testid attributes for automated testing**
- **AI Program Generation Timeout System**: Robust error handling for AI workout generation with multi-stage user feedback:
    - **60-Second Timeout Notification**: After 60 seconds, displays amber alert box with Clock icon and message: "Många tränar just nu – det tar lite längre tid än vanligt"
    - **120-Second Cancel Button**: After 2 minutes, shows "Avbryt och gå vidare" button (XCircle icon) allowing users to cancel generation
    - **5-Minute Auto-Timeout**: Frontend automatically aborts generation after 5 minutes, shows error toast, and navigates to Dashboard
    - **AbortController Integration**: Uses browser AbortController to properly abort in-flight HTTP requests when user cancels or timeout fires
    - **State Management**: `generationCancelled` flag resets on each new generation attempt, ensuring overlay reappears for retries
    - **Error Handling**: Distinguishes AbortError from real failures to suppress destructive toasts for manual cancellations
    - **User Experience**: Users never get stuck - always have escape route via cancel button or auto-timeout
- **Theme System**: Comprehensive 8-theme customization (magenta, purple, cyan, fire, forest, sunset, rose, slate) with light/dark mode support, applied via CSS custom properties and `data-theme` attribute. Themes are selectable during onboarding and via the Profile page, persisted in the database, and synced via local storage.
- **Components**: Utilizes Shadcn/UI for consistent design and Lucide React for icons.
- **User Flow**: Includes a multi-step onboarding process for user preferences and equipment setup, redirecting authenticated users from Landing page to Dashboard or Onboarding based on profile completion status.
- **Key Features**: OAuth authentication, multi-gym support with equipment management, AI-generated personalized workout programs, robust workout session tracking with flexible bulk editing, equipment recognition (Roboflow AI/QR scanning), and a foundational freemium model.
- **Personalized Training Tips & Contextual Advertising**: A smart notification system provides personalized training advice based on user profiles, linking to relevant promotional content for contextual advertising.
- **Flexible Workout Session Editing**: During active workout sessions, users can adjust sets/reps/weight with smart bulk-update functionality:
    - **Bulk Update Dialog**: When modifying weight/reps during a set, users are prompted to apply changes to all remaining sets
    - **Smart Rep Dialog**: When reps increase >3 from planned values, AI recommends increasing weight instead, with option to keep planned reps
    - **State Management**: Separates `plannedValues` (template baseline) from `originalValues` (last logged) for accurate change detection
    - **Error Handling**: Robust error handling prevents inconsistent bulk updates if set completion fails
    - **Backend Implementation**: Bulk update API filters by `exerciseTitle` to update all incomplete sets for an exercise
- **Resume Session Functionality**: If users start a workout and lose connection or navigate away, they can seamlessly resume where they left off:
    - **Automatic Detection**: Dashboard checks for active sessions (startedAt exists, completedAt is null) on load
    - **Resume Dialog**: Shows session name and start time, asking user to continue or cancel
    - **State Restoration**: ActiveSession automatically restores correct exercise and set based on completed logs
    - **Optimistic Updates**: Cancel action immediately updates UI cache before server confirmation
    - **Training History Filter**: Only completed sessions (completedAt IS NOT NULL) appear in history
    - **Technical Implementation**: Uses `urlSessionId` (from URL params) as the source of truth instead of asynchronous state synchronization. All queries, mutations, and API calls reference `urlSessionId` directly to avoid race conditions. Exercise logs are created immediately when sets are completed, enabling reliable session resumption.
- **Strict Workout Completion Validation**: Sessions cannot be marked complete unless all planned exercises and sets are finished:
    - **Frontend Validation**: SessionComplete page validates completed vs planned exercises before allowing completion
    - **Backend Validation**: POST /api/sessions/:id/complete verifies all template exercises/sets are logged before setting completedAt
    - **Three UI States**: Loading (validating template), Complete (all sets done), Incomplete (shows missing exercises list)
    - **Graceful Handling**: Deleted templates allow completion with existing logs; storage errors don't block users
    - **User Feedback**: Missing exercises clearly listed with planned vs completed set counts and "Fortsätt träna" button to resume
    - **Free-form Sessions**: Workouts without templates (no templateId) can be completed anytime

### System Design Choices
- **Security**: Protected routes enforce resource ownership checks (`userId` validation). Input validation uses Zod schemas with strict validation.
- **Database Schema**: Key tables include `user_profiles`, `gyms`, `user_equipment`, `workout_sessions`, and `exercise_logs`.
- **Development Mode**: A `/dev-onboarding` route allows testing features without full authentication.
- **Monetization Foundation**: Includes schema and API endpoints for managing promotional content, impressions, affiliate clicks, notification preferences, and user subscriptions.
- **Training Settings**: Users can adjust training preferences at any time via a dedicated route and API endpoint, with strict schema validation for updates.
- **Weekly Program Generation Rate Limiting**: Users are limited to 5 program generations per week, tracked in the database, with automatic weekly resets and 429 error responses for exceeding the limit.
- **1RM Tracking & Weight Suggestions**: Optional 1RM tracking for core lifts during onboarding/adjustment. Workout sessions provide 1RM-based weight suggestions using the Epley formula with RIR adjustment, rounded to 2.5kg increments. Exercise name matching uses normalization and an alias map.
- **Personalized Training Tips System**: Generates context-aware advice based on age, goals, motivation, and sport-specific guidance. Tips rotate daily and are linked to promotional placements for contextual advertising.
- **Affiliate Integration Architecture**: Training tips are connected to promotional placements, allowing tracking of impressions and clicks for attribution.
- **Exercise Video Library with Fuzzy Matching**: Matches AI-generated exercise names to a curated catalog with YouTube instruction videos.
    - **Exercise Catalog**: Stored in the `exercises` table with Swedish and English names, and YouTube video URLs.
    - **Filtering**: Exercises are pre-filtered based on user equipment before AI generation.
    - **Fuzzy Matching**: Multi-tier matching system for AI-generated exercise names, including exact matches, alias matching, and Levenshtein distance for typos. Unmapped exercises are logged for review.
    - **Video Integration**: Videos play in a modal with adaptive aspect ratios, using `youtube-nocookie.com`.
    - **Exercise Export**: An API endpoint allows exporting the exercise catalog to a CSV file.

## Health Data Integration
RepCompanion integrates with multiple health platforms through **Vital API (Junction)** to sync fitness and wellness metrics automatically.

### Vital API Integration (Active)
- **Provider**: Vital Health (Junction.com) - Sandbox EU environment
- **Purpose**: Multi-platform health data aggregation supporting Apple Health, Google Fit, Samsung Health, Fitbit, Oura, WHOOP, Garmin
- **Authentication**: OAuth 2.0 flow via Vital Link Widget
- **Key Features**:
  - Automatic data syncing via webhooks
  - Encrypted token storage using AES-256-GCM
  - Support for activity metrics (steps, calories, active minutes, distance)
  - Sleep tracking (duration, quality score)
  - Heart rate data (avg, resting, HRV)
  - VO2 Max and fitness metrics
- **Database Schema**:
  - `health_connections`: Stores platform connections with encrypted OAuth tokens
  - `health_metrics`: Daily metrics with composite unique key (user_id, metric_type, date)
  - `health_sync_logs`: Webhook processing audit trail
- **API Endpoints**:
  - `POST /api/health/connect` - Generate Link token for OAuth flow
  - `POST /api/health/webhook` - Receive data updates from Vital
  - `GET /api/health/connections` - List user's active connections
  - `GET /api/health/metrics` - Query metrics with date range filters
  - `GET /api/health/metrics/today` - Today's metrics summary
  - `DELETE /api/health/connections/:platform` - Disconnect a platform
- **UI Components**:
  - `HealthConnectButton`: Platform connection management dialog
  - `HealthMetricsCard`: Display synced health data on Dashboard
  - Integration in Profile page for managing connections
- **Security**: Webhook signature verification, token encryption, resource ownership validation

### Future Alternative: Terra API
- **Rationale**: For future scaling, Terra API offers broader device support (50+ wearables) but requires paid plans
- **Migration Path**: Terra provides similar OAuth-based integration and webhook system
- **Use Case**: Consider switching to Terra when requiring support for more niche wearables or enterprise-grade SLA

### Manual Input Fallback
Users who prefer not to connect health platforms can manually input weight, height, and other metrics via their profile settings.

## External Dependencies
- **Replit Auth**: For OAuth authentication (Apple, Google, Email).
- **Neon**: Provides the PostgreSQL database infrastructure.
- **Roboflow AI**: For equipment recognition from images (using the FitFuel model).
- **DeepSeek API**: For generating AI workout programs and suggesting alternative exercises.
- **Vital API (Junction)**: Multi-platform health data aggregation (Apple Health, Google Fit, Fitbit, Oura, WHOOP, Garmin, Samsung Health).
- **html5-qrcode**: For QR code scanning.
- **Firebase Cloud Messaging**: Planned for push notifications.
- **Stripe**: Planned for premium subscription management.