# AI Service V3 - Two-Step Program Generation

## Översikt

AI Service V3 implementerar en tvåstegsprocess för programgenerering:
1. **Steg 1: Analys** - Analyserar användarprofil och beräknar 1RM-värden + fokusfördelning
2. **Steg 2: Program** - Genererar faktiskt träningsprogram baserat på analysen

## AI Providers

Systemet stödjer tre AI-providers:
- **OpenAI** (GPT-4o / GPT-4o-mini)
- **Google Gemini** (1.5 Flash / 1.5 Pro)
- **DeepSeek** (Chat / Reasoner)

Endast en provider är aktiv åt gången (kontrolleras via miljövariabel).

## Konfiguration

### Miljövariabler

Lägg till i `.env`:

```bash
# Välj aktiv AI-provider (openai, gemini, deepseek)
AI_PROVIDER=openai

# Välj AI-version (v1, v2, v3)
# Sätt till "v3" för att använda tvåstegsprocessen
AI_VERSION=v3

# OpenAI (använder Replit AI Integrations)
AI_INTEGRATIONS_OPENAI_BASE_URL=...
AI_INTEGRATIONS_OPENAI_API_KEY=...

# Gemini (valfritt)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-1.5-flash  # eller gemini-1.5-pro

# DeepSeek (valfritt)
DEEPSEEK_API_KEY=your_deepseek_api_key
```

### Aktivera V3

För att använda V3 tvåstegsprocessen:

```bash
export AI_VERSION=v3
export AI_PROVIDER=openai  # eller gemini, deepseek
```

## Struktur

### Backend Filer

- `server/ai-providers.ts` - Provider-abstraktion (OpenAI, Gemini, DeepSeek)
- `server/ai-prompts-v3.ts` - System prompts för Steg 1 & 2
- `server/ai-service-v3.ts` - Huvudlogik för tvåstegsprocessen
- `server/ai-service-v3-adapter.ts` - Adapter för att konvertera V3-format till befintligt format

### iOS Filer

- `RepCompanioniOS/Models/AIResponseModels.swift` - Swift Codable-modeller för JSON-responser

## API-struktur

### Steg 1: Analys Response

```json
{
  "analysis_summary": "Kort sammanfattning...",
  "focus_distribution": {
    "styrka": 30,
    "volym": 30,
    "uthallighet": 25,
    "kondition": 15
  },
  "estimated_1rm_kg": {
    "bench_press": 80,
    "overhead_press": 50,
    "deadlift": 140,
    "squat": 120,
    "lat_pulldown": 70
  }
}
```

### Steg 2: Program Response

```json
{
  "program_name": "Träningsprogram",
  "sport_specific_note": "Anpassat för fotboll",
  "schedule": [
    {
      "day_id": 1,
      "day_name": "Måndag",
      "focus_area": "Överkropp - Push",
      "duration_minutes": 60,
      "exercises": [
        {
          "order": 1,
          "exercise_name": "Bänkpress",
          "exercise_id": "bench_press_barbell",
          "sets": 4,
          "reps": "8-10",
          "rest_seconds": 120,
          "load_type": "percentage_1rm",
          "load_value": 0.75,
          "calculated_weight_kg": 60,
          "notes": "Kontrollerad tempo"
        }
      ]
    }
  ]
}
```

## Testning

### Testa olika providers

1. **OpenAI:**
   ```bash
   export AI_PROVIDER=openai
   export AI_VERSION=v3
   npm run dev
   ```

2. **Gemini:**
   ```bash
   export AI_PROVIDER=gemini
   export GEMINI_API_KEY=your_key
   export AI_VERSION=v3
   npm run dev
   ```

3. **DeepSeek:**
   ```bash
   export AI_PROVIDER=deepseek
   export DEEPSEEK_API_KEY=your_key
   export AI_VERSION=v3
   npm run dev
   ```

## Fördelar med V3

1. **Bättre 1RM-estimering** - Analyssteget ger mer exakta värden
2. **Sportanpassning** - Fokusfördelning anpassas automatiskt för specifik sport
3. **Modulär design** - Lätt att byta provider
4. **Bättre prompts** - Separata prompts för analys vs program
5. **Testbarhet** - Lätt att jämföra providers

## Migrering

V3 är bakåtkompatibel via adapter. Befintlig kod fungerar som vanligt, men när `AI_VERSION=v3` är satt används tvåstegsprocessen.

## Nästa steg

1. Testa alla tre providers
2. Jämför prestanda (hastighet, kvalitet, kostnad)
3. Välj bästa provider baserat på resultat
4. Optimera prompts för vald provider

