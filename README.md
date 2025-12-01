# RepCompanion v2

En modern träningsapplikation med AI-genererade träningsprogram, progress tracking och smart övningsmatchning.

## Översikt

RepCompanion är en fullstack-applikation som hjälper användare att skapa personliga träningsprogram baserat på deras mål, nivå och tillgänglig utrustning. Appen använder AI för att generera anpassade träningsprogram och matchar övningar mot en omfattande övningskatalog.

## Funktioner

- 🤖 **AI-genererade träningsprogram** - Använder OpenAI, Gemini eller DeepSeek för att skapa personliga program
- 📱 **Multi-platform** - Web app (React/Vite), React Native mobilappar (Expo)
- 🏋️ **Smart övningsmatchning** - Fuzzy matching och alias-mappning för att matcha AI-genererade övningar
- 📊 **Progress tracking** - Spåra träningspass, vikt, reps och progression
- 🎯 **Personliga mål** - Stöd för olika träningsmål (styrka, hypertrofi, viktminskning, etc.)
- 🏋️‍♂️ **Utrustningshantering** - Registrera och scanna gymutrustning
- 📈 **Health integration** - Integration med Apple Health och Google Health Connect
- 🎨 **Tema-stöd** - Flera färgteman och dark mode

## Projektstruktur

```
RepCompanion/
├── client/              # Web frontend (React + Vite)
├── server/              # Backend (Express + TypeScript)
├── shared/              # Delad kod mellan frontend och backend
├── RepCompanionMobile/  # React Native app (Expo ~52)
├── RepCompanionMobile54/# React Native app (Expo ~54)
└── attached_assets/     # Design och referensmaterial
```

## Teknisk stack

### Frontend
- **Web**: React 18, Vite, TypeScript, Tailwind CSS
- **Mobile**: React Native, Expo
- **State Management**: TanStack Query (React Query)
- **UI Components**: Custom components + shadcn/ui

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL med Drizzle ORM
- **AI**: OpenAI, Google Gemini, DeepSeek
- **Authentication**: JWT tokens, Apple Sign-In, Google Sign-In

## Installation

### Förutsättningar

- Node.js 20+
- PostgreSQL database
- API keys för vald AI-provider (OpenAI, Gemini eller DeepSeek)

### Steg 1: Klona och installera

```bash
git clone <repository-url>
cd RepCompanion
npm install
```

### Steg 2: Konfigurera miljövariabler

Kopiera `.env.example` till `.env` och fyll i dina värden:

```bash
cp .env.example .env
```

Viktiga variabler:
- `DATABASE_URL` - PostgreSQL connection string
- `AI_PROVIDER` - Välj: `openai`, `gemini`, eller `deepseek`
- `AI_VERSION` - Välj: `v1`, `v2`, eller `v3`
- API keys för vald provider

### Steg 3: Setup databas

```bash
# Kör migreringar
npm run db:migrate

# Seed övningskatalog
npm run seed:exercises
```

### Steg 4: Starta utvecklingsservern

```bash
# Starta backend och frontend
npm run dev

# Eller starta med keep-alive (rekommenderas)
npm run dev:keepalive
```

## AI Programgenerering

Systemet stödjer tre versioner av AI-generering:

### V1 (Legacy)
Enstegsgenerering med DeepSeek.

### V2
Förbättrad enstegsgenerering med optimerade prompts.

### V3 (Rekommenderas)
Tvåstegsprocess:
1. **Analys** - Beräknar 1RM-värden och fokusfördelning
2. **Program** - Genererar träningsprogram baserat på analysen

Se [AI_V3_README.md](./AI_V3_README.md) för detaljerad dokumentation.

## API Endpoints

### Autentisering
- `POST /api/auth/apple` - Apple Sign-In
- `POST /api/auth/google` - Google Sign-In
- `GET /api/auth/user` - Hämta användarinfo

### Program
- `GET /api/program/status` - Programgenereringsstatus
- `GET /api/program/templates` - Hämta träningsprogram
- `POST /api/program/generate` - Generera nytt program

### Övningar
- `GET /api/exercises/catalog` - Övningskatalog
- `GET /api/debug/exercise-match` - Testa övningsmatchning

Se [SERVER_README.md](./SERVER_README.md) för fullständig API-dokumentation.

## Utveckling

### Kodstruktur

- **TypeScript** används genomgående
- **Drizzle ORM** för databasinteraktioner
- **Zod** för schema-validering
- **Modulär AI-service** - Lätt att byta mellan providers

### Viktiga filer

- `server/ai-service-v3.ts` - AI-generering (V3)
- `server/exercise-matcher.ts` - Övningsmatchning
- `server/storage.ts` - Databasoperationer
- `server/routes.ts` - API endpoints
- `shared/schema.ts` - Databasscheman

### Testing

```bash
# Testa onboarding flow
npm run test:onboarding
```

## Deployment

### Backend

Backend kan deployas på:
- Replit (med Replit Auth)
- Vercel
- Railway
- Heroku
- Egen server

### Frontend

Web frontend kan deployas på:
- Vercel (rekommenderas)
- Netlify
- GitHub Pages

### Mobile Apps

Mobile apps byggs med Expo:
```bash
cd RepCompanionMobile54
eas build
```

## Miljövariabler

Se `.env.example` för fullständig lista. Viktiga variabler:

- `DATABASE_URL` - PostgreSQL connection string
- `AI_PROVIDER` - `openai`, `gemini`, eller `deepseek`
- `AI_VERSION` - `v1`, `v2`, eller `v3`
- `PORT` - Server port (default: 5000)
- `JWT_SECRET` - Secret för JWT tokens

## Bidrag

Projektet är under aktiv utveckling. För frågor eller buggrapporter, öppna ett issue.

## Licens

[Lägg till licens här]

## Changelog

### v2.0
- AI V3 tvåstegsgenerering
- Förbättrad övningsmatchning
- Beskrivande template-namn
- Status endpoint för programgenerering
- Förbättrad felhantering i iOS app

