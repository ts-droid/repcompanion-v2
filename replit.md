# Fitness Training PWA

A Progressive Web App for personalized fitness training with AI-generated workout programs, Apple Health integration, and session tracking.

## Project Overview

Mobile-first fitness application with dark theme inspired by professional fitness apps. Features include:
- OAuth authentication (Apple, Google, Email) via Replit Auth
- Multi-step onboarding flow for user preferences
- Apple Health integration for user metrics
- AI-generated personalized workout programs based on:
  - Training goals (strength/volume/endurance/cardio)
  - Workout frequency and session duration
  - Available gym equipment
- Workout session tracking with exercise logging
- Ability to edit AI suggestions or create custom workouts

## Architecture

### Tech Stack
- **Frontend**: React + Vite + TypeScript + TailwindCSS + Shadcn/UI
- **Backend**: Express + Node.js
- **Database**: PostgreSQL (Neon-backed Replit database)
- **Auth**: Replit Auth with OIDC (Apple, Google, Email)
- **State Management**: TanStack Query v5
- **Routing**: Wouter
- **Validation**: Zod + Drizzle-Zod

### Database Schema
- **users**: Auth user data (managed by Replit Auth)
- **sessions**: Session storage (managed by express-session)
- **user_profiles**: Training preferences, goals, onboarding status, AI program data
- **gyms**: User's gym locations with isActive flag for current gym
- **user_equipment**: Available gym equipment (linked to gyms via gymId, NOT NULL)
- **workout_sessions**: Training sessions with completion tracking
- **exercise_logs**: Exercise sets with weight/reps tracking

### Security
All protected routes verify resource ownership before allowing access:
- Session cookies are environment-aware (secure only in production)
- All resource-accessing routes check `userId` ownership
- **Gym ownership validation**: Equipment creation validates gym belongs to user (prevents cross-tenant attacks)
- **Equipment ownership validation**: Equipment deletion validates equipment belongs to user
- Zod validation on all mutations with 400 error responses
- Immutable fields (like `workoutSessionId`) protected from updates

## Key Files

### Backend
- `server/routes.ts`: API routes with ownership checks and validation
- `server/storage.ts`: Database CRUD operations via Drizzle ORM
- `server/replitAuth.ts`: Replit Auth integration and session management
- `shared/schema.ts`: Drizzle schema definitions and Zod validation schemas

### Frontend
- `client/src/App.tsx`: Main app with authenticated/unauthenticated routing
- `client/src/pages/Landing.tsx`: Landing page with login options
- `client/src/pages/Dashboard.tsx`: Main dashboard with AI programs and navigation
- `client/src/pages/Profile.tsx`: User profile with goals, schedule, and gym info
- `client/src/pages/Gyms.tsx`: Gym management (create, delete, activate gyms with equipment scanner)
- `client/src/pages/Onboarding.tsx`: Multi-step onboarding flow
- `client/src/hooks/useAuth.ts`: Authentication context hook

## Development

### Running the Project
```bash
npm run dev  # Starts Express + Vite on port 5000
```

### Development Mode (No Login Required)
For testing onboarding and features without authentication:
- Navigate to `/dev-onboarding` to access onboarding flow without login
- Backend automatically creates a dev-user (dev-user-123) in the database
- All API endpoints work in development mode with mock authentication
- Only active when NODE_ENV=development (disabled in production)
- Dev-user data persists in development database for testing

### Database Migrations
```bash
npm run db:push         # Sync schema to database
npm run db:push --force # Force sync (use when warned about data loss)
```

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection (auto-provided)
- `SESSION_SECRET`: Session encryption key (auto-provided)
- `ISSUER_URL`: OIDC issuer URL (auto-provided by Replit Auth)
- `CLIENT_ID`: OIDC client ID (auto-provided by Replit Auth)
- `CLIENT_SECRET`: OIDC client secret (auto-provided by Replit Auth)

## API Routes

### Authentication
- `GET /api/auth/user`: Get current authenticated user
- `GET /api/auth/login`: Initiate OIDC login flow
- `GET /api/auth/callback`: OIDC callback handler
- `GET /api/auth/logout`: Logout and destroy session

### User Profile & Onboarding
- `GET /api/profile`: Get user profile
- `POST /api/profile`: Create/update user profile
- `POST /api/onboarding/complete`: Complete onboarding flow with profile + equipment (atomic with deferred completion flags)

### Gyms
- `GET /api/gyms`: Get user's gyms list
- `POST /api/gyms`: Create new gym
- `PATCH /api/gyms/:id/activate`: Set gym as active (with ownership check)
- `DELETE /api/gyms/:id`: Delete gym (with ownership check, cannot delete active gym)

### Equipment
- `GET /api/equipment`: Get user's equipment list (all gyms)
- `POST /api/equipment`: Add equipment (requires gymId, validates gym ownership)
- `POST /api/equipment/recognize`: Recognize equipment from image using Roboflow AI (requires ROBOFLOW_API_KEY)
- `DELETE /api/equipment/:id`: Remove equipment (validates equipment ownership)

### AI Workout Generation
- `POST /api/workouts/generate`: Generate personalized AI workout program (requires completed onboarding)

### Workout Sessions
- `GET /api/sessions`: Get user's workout sessions
- `POST /api/sessions`: Create new workout session
- `GET /api/sessions/:id`: Get specific session (with ownership check)
- `POST /api/sessions/:id/complete`: Complete session (with ownership check)

### Exercise Logs
- `GET /api/sessions/:sessionId/exercises`: Get exercises for session (with ownership check)
- `POST /api/exercises`: Create exercise log (validates session ownership)
- `PATCH /api/exercises/:id`: Update exercise log (validates ownership, forbids workoutSessionId changes)

## Current Progress

### Completed
- ✅ Replit Auth integration with Apple, Google, Email OAuth
- ✅ PostgreSQL database with complete schema including gyms table
- ✅ **Multi-gym support**: Users can create, manage, and switch between multiple gyms
- ✅ **Gym-equipment relationship**: Equipment linked to gyms via gymId (NOT NULL with unique constraint)
- ✅ **Security hardened**: Gym and equipment ownership validation on all mutations
- ✅ Storage layer with all CRUD operations and conflict handling
- ✅ Authentication middleware and protected routes
- ✅ Resource ownership checks on all routes
- ✅ Zod validation with proper error handling and 400 responses
- ✅ Server-side validation for all ranges (goals 0-100, sessions 1-7, duration 15-180)
- ✅ Landing page with login functionality
- ✅ Auth flow routing (authenticated/unauthenticated)
- ✅ Development mode (`/dev-onboarding`) for testing without authentication
- ✅ Multi-step onboarding flow with atomic completion endpoint:
  - Step 1: Welcome & motivation selection
  - Step 2: Apple Health connection (optional)
  - Step 3: Training goals (strength/volume/endurance/cardro sliders)
  - Step 4: Schedule preferences (days/week, session duration)
  - Step 5: Equipment selection with manual selection + AI camera/QR scanning
  - Deferred completion flags prevent partial onboarding states
  - Unique constraint prevents duplicate equipment entries
  - Idempotent operations allow safe retries
- ✅ Equipment scanning feature with hybrid approach:
  - **Primary Method**: Camera AI - Uses Roboflow FitFuel model to recognize 29 equipment types from images
  - **Secondary Method**: QR Code - Scans QR codes with equipment data using html5-qrcode
  - **Fallback Method**: Manual selection - Browse and select from equipment grid
  - Clear visual hierarchy: "Recommended" badges, color highlighting, explanatory text
  - Scanner modal with tabs and info boxes explaining each method
  - Auto-matching of detected equipment to internal equipment list
  - Integrated into onboarding Step 5 with prominent scanning button
  - Backend endpoint POST /api/equipment/recognize for AI recognition
  - Equipment mapping system (29 equipment types, expanded from original 12)
  - Requires ROBOFLOW_API_KEY secret for AI recognition
- ✅ AI workout generation using DeepSeek API:
  - POST /api/workouts/generate endpoint with full Zod validation
  - Generates personalized programs based on user goals, equipment, and schedule
  - Validates AI output structure (phases → sessions → exercises)
  - Stores program in aiProgramData field
  - Dashboard displays generated programs or "Generate Program" button
- ✅ **AI Alternative Exercise System**:
  - Equipment detection on workout start validates all required equipment
  - Warning dialog shows missing equipment before starting session
  - Alternative exercises suggested using DeepSeek AI
  - Alternatives page displays 3 AI-suggested alternatives per missing exercise
  - User can accept alternatives (replaces original in session) or skip exercises
  - POST /api/workouts/suggest-alternatives endpoint with Zod validation
  - Equipment compatibility checking via shared utility
- ✅ Dashboard with real data:
  - Profile fetching with onboarding status check
  - Redirects to onboarding if not completed
  - Shows AI program or generate button
  - Functional header buttons (logout, notifications, profile navigation)
  - PromoCard integration for dashboard hero banner placement
- ✅ Profile page:
  - User info, training goals, schedule
  - Active gym display with equipment count
  - Navigation to gym management
- ✅ Gym Management page:
  - List all gyms with active/inactive status
  - Create new gym with equipment scanner integration
  - Delete gyms (with confirmation, cannot delete active gym)
  - Activate/switch between gyms
  - Equipment scanner modal for adding equipment to gyms
- ✅ **Monetization Foundation (Free + Premium Model)**:
  - Database schema: promo_content, promo_impressions, affiliate_clicks, notification_preferences, notification_schedule, user_subscriptions
  - Storage layer with CRUD operations for all monetization tables
  - PromoService with placement-based ad serving, frequency capping (max 1 impression per placement per 24hrs), and user preference filtering
  - API endpoints with full Zod validation:
    - GET /api/promos/:placement (validates placement param)
    - POST /api/promos/:id/impression (validates id param + placement body)
    - POST /api/affiliate/click/:id (validates id param)
    - GET/POST /api/notification-preferences (validates full payload)
    - GET /api/subscription (stub for premium status)
  - PromoCard component using TanStack Query for fetching/tracking promos
  - Composite indexes on tracking tables for query performance
  - Placement types: dashboard_hero, workout_complete, profile_tile

- ✅ **Workout Session Tracking (Complete End-to-End Flow)**:
  - Dashboard with tab-based navigation (Home, Programs, Stats, Profile)
  - **Programs Tab with Pass Cycling**: Complete redesign from AI program JSON display
    - Shows all training passes (Pass A, B, C...) as cards in grid layout
    - Next pass automatically highlighted with "Nästa" badge and border-primary
    - Each card displays pass name and exercise count
    - Click next pass → navigate directly to /warmup (no dialog)
    - Click other pass → warning dialog about muscle overload from off-cycle training
    - Warning dialog: "Hoppa i träningscykeln?" with "Avbryt" / "Fortsätt ändå" buttons
    - Automatic cycling via lastCompletedTemplateId (wraps from last to first)
    - GET /api/program/templates endpoint with metadata (exerciseCount, isNext flag)
    - Migration bug fixed: createProgramTemplatesFromAI now correctly maps exerciseTitle from AI
  - ActiveSession page for in-workout tracking:
    - Exercise-by-exercise progression with progress bar
    - Equipment validation with warning dialog
    - **Prefilled inputs for quick set completion**: weight and reps auto-filled from template
    - parseReps helper handles range strings ("8-10" → "8") and numeric values
    - Values retained between sets for streamlined workflow
    - Set-by-set logging (weight, reps) - user can click "Set avklarat" immediately
    - Real-time timer showing elapsed minutes
    - Creates workout session and exercise logs via API
    - Error handling with user feedback toasts
  - SessionComplete page with celebration:
    - Confetti animation
    - Session statistics (duration, exercises, sets, total weight)
    - Notes textarea for post-workout reflections
    - PromoCard with "workout_complete" placement
    - Proper query invalidation for real-time stats updates
  - Stats tab showing workout history with date, time, completion status
  - Fixed navigation: removed duplicate Avatar button, profile only in BottomNav
  - Home tab Snabbstart: "Starta pass!" removed, replaced with "Visa träningsprogram" button

### Upcoming
- ⏳ Apple Health API integration for user metrics
- ⏳ Workout editing and custom workout creation
- ⏳ Notification preferences UI in Profile page
- ⏳ Firebase Cloud Messaging setup for push notifications
- ⏳ Notification scheduler service with motivational quotes and affiliate CTAs
- ⏳ Premium subscription with Stripe integration
- ⏳ Premium-only features: ad-free experience, advanced analytics

## Design Guidelines

### Theme
- Dark theme with green accents
- iOS-inspired mobile-first UI
- Professional fitness app aesthetic

### Colors (to be configured in index.css)
- Primary: Green accent color
- Background: Dark background
- Card: Slightly elevated dark surface
- Text: High contrast with secondary/tertiary levels

### Components
- Using Shadcn/UI component library
- Consistent spacing and padding
- Hover/active elevation interactions
- Icons from Lucide React

## Notes

- Session cookies work in both local development (HTTP) and production (HTTPS)
- All mutations validate input using Drizzle-Zod schemas
- Exercise logs cannot change their parent workout session after creation
- Equipment deletion verifies ownership before removing
