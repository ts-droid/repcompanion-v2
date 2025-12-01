/**
 * AI Prompts V3 - Two-Step Process
 * Step 1: Analysis (estimates 1RM and focus distribution)
 * Step 2: Program (generates actual workout program)
 */

export interface AnalysisContext {
  motivationType: string;
  trainingLevel: string;
  specificSport?: string;
  age?: number;
  sex?: string;
  bodyWeight?: number;
  height?: number;
  sessionsPerWeek: number;
  sessionDuration: number;
}

export interface ProgramContext extends AnalysisContext {
  focusDistribution: {
    strength: number;
    hypertrophy: number;
    endurance: number;
    cardio: number;
  };
  estimated1RM: {
    benchPress: number;
    overheadPress: number;
    deadlift: number;
    squat: number;
    latPulldown: number;
  };
  availableEquipment: string[];
}

/**
 * Step 1: Analysis System Prompt
 */
export const ANALYSIS_SYSTEM_PROMPT = `Role: You are an expert Sports Physiologist and Data Analyst for an iOS fitness app.

Task: Analyze user metrics and generate a training profile in strict JSON format.

Rules:
1. Language: All text content in the JSON must be in Swedish.
2. 1RM Estimation: Use standard strength standards (e.g., Wilks, ratio to bodyweight) based on Gender/Weight/Level.
   - Rehab/Beginner: Be conservative (-20% margin).
   - Elite: Use competitive standards.
3. Sport Logic: If a specific sport is provided, adjust 'focus_distribution' heavily towards that sport's demands (e.g., Hockey = Power/Legs, Swimming = Endurance/Lats).

Output Format: Strict JSON only. No markdown fencing (\\\`\\\`\\\`json), just raw JSON.`;

/**
 * Step 1: Analysis User Prompt Template
 */
export function buildAnalysisUserPrompt(context: AnalysisContext): string {
  const sportNote = context.specificSport 
    ? `\nSpecifik sport: ${context.specificSport}`
    : "";

  return `Analysera följande användarprofil och generera en träningsanalys:

Motivation: ${context.motivationType}
Träningsnivå: ${context.trainingLevel}${sportNote}
Ålder: ${context.age || "Ej angiven"}
Kön: ${context.sex || "Ej angivet"}
Vikt: ${context.bodyWeight || "Ej angiven"} kg
Längd: ${context.height || "Ej angiven"} cm
Pass per vecka: ${context.sessionsPerWeek}
Passlängd: ${context.sessionDuration} minuter

Generera JSON med följande struktur:
{
  "analysis_summary": "Kort sammanfattning av användarens profil och träningsbehov (2-3 meningar på svenska)",
  "focus_distribution": {
    "styrka": <0-100>,
    "volym": <0-100>,
    "uthallighet": <0-100>,
    "kondition": <0-100>
  },
  "estimated_1rm_kg": {
    "bench_press": <nummer>,
    "overhead_press": <nummer>,
    "deadlift": <nummer>,
    "squat": <nummer>,
    "lat_pulldown": <nummer>
  }
}

VIKTIGT: Summan av focus_distribution måste vara exakt 100.`;
}

/**
 * Step 2: Program System Prompt
 */
export const PROGRAM_SYSTEM_PROMPT = `Role: You are an Elite Strength & Conditioning Coach.

Task: Generate a specific workout schedule based on confirmed user data.

Rules:
1. Language: Swedish.
2. Equipment Strictness: NEVER include exercises requiring equipment not listed in 'Available Equipment'.
3. Sport Specificity: If 'Specific Sport' is set, prioritize exercises that improve performance in that sport (Prehab + Power).
4. Load Calculation:
   - If 'load_type' is 'percentage_1rm', calculate 'calculated_weight_kg' using the user's confirmed 1RM.
   - Round to nearest 2.5 kg.
   - If 1RM is not applicable (bodyweight/dumbbells), use RPE.

Output Format: Strict JSON only.`;

/**
 * Step 2: Program User Prompt Template
 */
export function buildProgramUserPrompt(context: ProgramContext): string {
  const equipmentList = context.availableEquipment.length > 0
    ? context.availableEquipment.join(", ")
    : "Kroppsvikt (inga vikter)";

  const sportNote = context.specificSport
    ? `\nSpecifik sport: ${context.specificSport} - Anpassa övningar för denna sport.`
    : "";

  return `Generera ett träningsprogram baserat på följande data:

Användarprofil:
- Motivation: ${context.motivationType}
- Träningsnivå: ${context.trainingLevel}${sportNote}
- Ålder: ${context.age || "Ej angiven"}
- Kön: ${context.sex || "Ej angivet"}
- Vikt: ${context.bodyWeight || "Ej angiven"} kg

Träningsfokus (summa = 100%):
- Styrka: ${context.focusDistribution.strength}%
- Volym: ${context.focusDistribution.hypertrophy}%
- Uthållighet: ${context.focusDistribution.endurance}%
- Kondition: ${context.focusDistribution.cardio}%

Uppskattade 1RM (kg):
- Bänkpress: ${context.estimated1RM.benchPress}
- Stående press: ${context.estimated1RM.overheadPress}
- Marklyft: ${context.estimated1RM.deadlift}
- Knäböj: ${context.estimated1RM.squat}
- Lat pulldown: ${context.estimated1RM.latPulldown}

Tillgänglig utrustning: ${equipmentList}

Programkrav:
- ${context.sessionsPerWeek} pass per vecka
- Varje pass: ${context.sessionDuration} minuter (±10% tolerans)

Generera JSON med följande struktur:
{
  "program_name": "<Programmets namn på svenska>",
  "sport_specific_note": "<Notering om sportanpassning, eller null om ingen sport>",
  "schedule": [
    {
      "day_id": 1,
      "day_name": "<Veckodag på svenska>",
      "focus_area": "<Fokusområde, t.ex. 'Överkropp - Push' eller null>",
      "duration_minutes": <nummer>,
      "exercises": [
        {
          "order": 1,
          "exercise_name": "<Övningsnamn på svenska>",
          "exercise_id": "<Unikt ID, t.ex. 'squat_barbell'>",
          "sets": <nummer>,
          "reps": "<Antal reps, t.ex. '8-12' eller '10'>",
          "rest_seconds": <nummer>,
          "load_type": "percentage_1rm" | "rpe" | "bodyweight" | "fixed_weight",
          "load_value": <nummer>,
          "calculated_weight_kg": <nummer eller null>,
          "notes": "<Noteringar på svenska eller null>"
        }
      ]
    }
  ]
}

VIKTIGT:
- Varje pass måste vara ${context.sessionDuration} minuter (±10%).
- Använd ENDAST utrustning från listan ovan.
- Om load_type är "percentage_1rm", beräkna calculated_weight_kg baserat på 1RM-värdena.
- Om load_type är "rpe", använd load_value som RPE (1-10).
- Om load_type är "bodyweight", sätt calculated_weight_kg till null.`;
}

