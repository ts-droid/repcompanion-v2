# Fitness Training PWA

## Overview
This Progressive Web App provides a mobile-first, dark-themed fitness experience. Its core purpose is to offer personalized fitness training through AI-generated workout programs, integrate with Apple Health for user metrics, and enable detailed session tracking. The project aims to deliver a professional fitness app aesthetic, supporting personalized workout planning, equipment management across multiple gyms, and a foundation for a freemium monetization model.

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
    - Maintain a dark theme with green accents, adhering to an iOS-inspired mobile-first UI.
    - All database operations should leverage Drizzle ORM.

## System Architecture
The application is built as a Progressive Web App (PWA) with a mobile-first design, featuring a dark theme and green accents inspired by professional fitness applications.

### Tech Stack
- **Frontend**: React, Vite, TypeScript, TailwindCSS, Shadcn/UI
- **Backend**: Express, Node.js
- **Database**: PostgreSQL (Neon-backed Replit database)
- **Authentication**: Replit Auth with OIDC (Apple, Google, Email)
- **State Management**: TanStack Query v5
- **Routing**: Wouter
- **Validation**: Zod, Drizzle-Zod

### UI/UX Decisions
- **Theme**: Dark theme with green accents, iOS-inspired mobile-first interface.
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

### System Design Choices
- **Security**: All protected routes enforce resource ownership checks (`userId` validation). Session cookies are environment-aware. Input validation is handled via Zod schemas with `.strict()` validation to reject unknown fields, returning 400 errors for invalid data. Immutable fields (userId, id, createdAt, updatedAt) are protected from updates through dedicated update schemas (e.g., `UpdateUserProfile` type).
- **Database Schema**: Key tables include `user_profiles`, `gyms`, `user_equipment`, `workout_sessions`, and `exercise_logs`, with careful consideration for relationships and constraints (e.g., `gymId` NOT NULL for `user_equipment`).
- **Development Mode**: A `/dev-onboarding` route allows testing features without full authentication, automatically creating a dev-user.
- **Monetization Foundation**: Includes schema and API endpoints for managing `promo_content`, `promo_impressions`, `affiliate_clicks`, `notification_preferences`, and `user_subscriptions`, supporting a free and premium model.
- **Training Settings**: Users can adjust training preferences at any time via `/adjust-training` route. PATCH `/api/profile` endpoint validates and updates only allowed fields (trainingGoals, goalStrength, goalVolume, goalEndurance, goalCardio, sessionsPerWeek, sessionDuration) using strict schema validation.
- **1RM Tracking & Weight Suggestions**: Users can optionally input their 1RM (one-rep max) values for five core lifts (bench press, overhead press, deadlift, squat, lat pulldown) during onboarding or training adjustment. During workouts, ActiveSession displays 1RM-based weight suggestions calculated using the Epley formula with RIR adjustment (weight = oneRM / (1 + (targetReps + RIR) / 30), where RIR=2 by default). This ensures users train with ~2 reps left in reserve for safety and long-term progression. Weights are rounded to nearest 2.5kg (standard plate increment). Exercise name matching uses normalization (strips punctuation/parentheses) plus a comprehensive alias map (~50 variations) covering common compound lifts in Swedish and English. Falls back gracefully to AI suggestions when no 1RM match is found.

## External Dependencies
- **Replit Auth**: For OAuth authentication (Apple, Google, Email).
- **Neon**: Provides the PostgreSQL database infrastructure.
- **Roboflow AI**: Used for equipment recognition from images (`/api/equipment/recognize` endpoint), specifically with the FitFuel model. Requires `ROBOFLOW_API_KEY`.
- **DeepSeek API**: Utilized for generating AI workout programs and suggesting alternative exercises.
- **Apple Health Kit**: Planned integration for user metrics.
- **html5-qrcode**: For QR code scanning capabilities.
- **Firebase Cloud Messaging**: Planned for push notifications.
- **Stripe**: Planned for premium subscription management.