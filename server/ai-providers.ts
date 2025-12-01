/**
 * AI Provider Service
 * Supports OpenAI, Google Gemini, and DeepSeek
 * Only one provider is active at a time (controlled by env variable)
 */

import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";

export type AIProvider = "openai" | "gemini" | "deepseek";

// Get active provider from environment (default: openai)
export const ACTIVE_PROVIDER: AIProvider = (process.env.AI_PROVIDER as AIProvider) || "openai";

console.log(`[AI PROVIDER] Active provider: ${ACTIVE_PROVIDER}`);

// Initialize OpenAI client
const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY
});

// Initialize Gemini client (if API key is available)
let geminiClient: GoogleGenerativeAI | null = null;
if (process.env.GEMINI_API_KEY) {
  geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

// DeepSeek API configuration
const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

export interface AIRequest {
  systemPrompt: string;
  userPrompt: string;
  responseFormat?: "json" | "text";
  maxTokens?: number;
  temperature?: number;
}

export interface AIResponse {
  content: string;
  finishReason?: string;
}

/**
 * Call OpenAI API
 */
async function callOpenAI(request: AIRequest): Promise<AIResponse> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o", // or "gpt-4o-mini" for faster/cheaper
    messages: [
      {
        role: "system",
        content: request.systemPrompt,
      },
      {
        role: "user",
        content: request.userPrompt,
      }
    ],
    response_format: request.responseFormat === "json" ? { type: "json_object" } : undefined,
    max_tokens: request.maxTokens || 16000,
    temperature: request.temperature || 0.7,
  });

  return {
    content: response.choices[0]?.message?.content || "",
    finishReason: response.choices[0]?.finish_reason || undefined,
  };
}

/**
 * Call Google Gemini API
 */
async function callGemini(request: AIRequest): Promise<AIResponse> {
  if (!geminiClient) {
    throw new Error("Gemini API key not configured");
  }

  const model = geminiClient.getGenerativeModel({ 
    model: "gemini-1.5-flash", // or "gemini-1.5-pro" for better quality
  });

  // Build generation config
  const generationConfig: any = {
    temperature: request.temperature || 0.7,
    maxOutputTokens: request.maxTokens || 16000,
  };

  // Add JSON mode if requested
  if (request.responseFormat === "json") {
    generationConfig.responseMimeType = "application/json";
  }

  const result = await model.generateContent([
    {
      role: "user",
      parts: [
        { text: `${request.systemPrompt}\n\n${request.userPrompt}` }
      ],
    }
  ], {
    generationConfig,
  });

  const response = result.response;
  const text = response.text();

  return {
    content: text,
    finishReason: response.candidates?.[0]?.finishReason || undefined,
  };
}

/**
 * Call DeepSeek API
 */
async function callDeepSeek(request: AIRequest): Promise<AIResponse> {
  if (!DEEPSEEK_API_KEY) {
    throw new Error("DeepSeek API key not configured");
  }

  // DeepSeek doesn't have strict JSON mode, so we add instruction to prompt
  let userPrompt = request.userPrompt;
  if (request.responseFormat === "json") {
    userPrompt += "\n\nIMPORTANT: Output ONLY the JSON object. Do not wrap in markdown code blocks. Start with '{' and end with '}'.";
  }

  const response = await fetch(DEEPSEEK_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat", // or "deepseek-reasoner" for better logic
      messages: [
        {
          role: "system",
          content: request.systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        }
      ],
      temperature: request.temperature || 0.7,
      max_tokens: request.maxTokens || 16000,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`DeepSeek API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json() as any;
  const content = data.choices?.[0]?.message?.content;

  if (!content || typeof content !== 'string') {
    throw new Error("DeepSeek returned invalid response");
  }

  return {
    content: content.trim(),
    finishReason: data.choices?.[0]?.finish_reason || undefined,
  };
}

/**
 * Main function to call the active AI provider
 */
export async function callAIProvider(request: AIRequest): Promise<AIResponse> {
  console.log(`[AI PROVIDER] Calling ${ACTIVE_PROVIDER}...`);
  
  try {
    switch (ACTIVE_PROVIDER) {
      case "openai":
        return await callOpenAI(request);
      case "gemini":
        return await callGemini(request);
      case "deepseek":
        return await callDeepSeek(request);
      default:
        throw new Error(`Unknown AI provider: ${ACTIVE_PROVIDER}`);
    }
  } catch (error: any) {
    console.error(`[AI PROVIDER] Error calling ${ACTIVE_PROVIDER}:`, error.message);
    throw error;
  }
}

/**
 * Parse JSON response from AI (handles markdown code blocks)
 */
export function parseAIJSONResponse(content: string): any {
  // Remove markdown code blocks if present
  let cleaned = content.trim();
  cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
  cleaned = cleaned.replace(/^```\s*/i, '').replace(/\s*```$/, '');
  
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    // Try to fix common JSON issues
    const fixed = cleaned
      .replace(/([,\s])"(\w+)":/g, '$1"$2":')
      .replace(/,\s*}/g, '}')
      .replace(/,\s*]/g, ']')
      .trim();
    
    try {
      return JSON.parse(fixed);
    } catch (retryError) {
      console.error("[AI PROVIDER] JSON parse error:", error);
      console.error("[AI PROVIDER] Raw content (first 500 chars):", cleaned.substring(0, 500));
      throw new Error("Failed to parse AI response as JSON");
    }
  }
}

