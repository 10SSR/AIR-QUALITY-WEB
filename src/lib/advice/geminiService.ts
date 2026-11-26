import { GoogleGenAI, Type } from '@google/genai';
import { AirSnapshot } from '@/types/air';
import {
  HouseholdProfile,
  AdviceResponse,
  AdviceResponseSchema,
  FollowUpResponse,
  FollowUpResponseSchema,
} from '@/types/advice';
import { SAANS_SAATHI_SYSTEM_PROMPT } from '@/prompts/saansSaathiPrompt';
import { buildAdvicePrompt, buildFollowUpPrompt } from '@/prompts/builder';
import { getWHORatio } from '@/lib/aqi/calculator';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { generateRuleBasedAdvice } from './ruleEngine';

export interface AdviceResult {
  advice: AdviceResponse;
  source: 'gemini' | 'rule-based';
  modelUsed?: string;
  isFallback: boolean;
}

export class GeminiService {
  private getClientAndModel(): { client: GoogleGenAI | null; modelName: string } {
    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    if (apiKey && apiKey.trim() !== '') {
      return { client: new GoogleGenAI({ apiKey }), modelName };
    }
    return { client: null, modelName };
  }

  async getPersonalizedAdvice(
    airSnapshot: AirSnapshot,
    profile: HouseholdProfile,
    language: 'en' | 'hi' = 'en'
  ): Promise<AdviceResult> {
    const { client, modelName } = this.getClientAndModel();

    // If no client / key, immediately use verified rule-based engine
    if (!client) {
      const fallbackAdvice = generateRuleBasedAdvice(airSnapshot, profile, language);
      return {
        advice: fallbackAdvice,
        source: 'rule-based',
        isFallback: true,
      };
    }

    const whoRatio = getWHORatio(airSnapshot.pm25, airSnapshot.pm10);
    const bestWindow = findBestOutdoorWindow(airSnapshot.forecastHourly);
    const userPrompt = buildAdvicePrompt({
      airSnapshot,
      profile,
      whoRatio,
      bestOutdoorWindow: bestWindow,
      language,
    });

    // Try Gemini with structured responseSchema and Zod validation, retry once on failure
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await client.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction: SAANS_SAATHI_SYSTEM_PROMPT,
            temperature: 0.2, // Low temperature for high factual adherence and low variance
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                riskLevel: {
                  type: Type.STRING,
                  enum: ['Low', 'Moderate', 'High', 'Severe', 'Hazardous'],
                },
                dailyRoutine: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      action: { type: Type.STRING },
                      why: { type: Type.STRING },
                      impact: { type: Type.STRING },
                      whenToDo: { type: Type.STRING },
                    },
                    required: ['action', 'why', 'impact', 'whenToDo'],
                  },
                },
                indoorAir: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      action: { type: Type.STRING },
                      why: { type: Type.STRING },
                      impact: { type: Type.STRING },
                    },
                    required: ['action', 'why', 'impact'],
                  },
                },
                sustainableAlternatives: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      action: { type: Type.STRING },
                      why: { type: Type.STRING },
                      impact: { type: Type.STRING },
                    },
                    required: ['action', 'why', 'impact'],
                  },
                },
                profileSpecificNotes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      memberType: { type: Type.STRING },
                      advice: { type: Type.STRING },
                    },
                    required: ['memberType', 'advice'],
                  },
                },
                whatToWatch: { type: Type.STRING },
                healthDisclaimer: { type: Type.STRING },
                cleanAirScore: { type: Type.NUMBER },
              },
              required: [
                'headline',
                'riskLevel',
                'dailyRoutine',
                'indoorAir',
                'sustainableAlternatives',
                'profileSpecificNotes',
                'whatToWatch',
                'healthDisclaimer',
                'cleanAirScore',
              ],
            },
          },
        });

        const rawText = response.text?.trim();
        if (!rawText) throw new Error('Empty response from Gemini');

        const parsed = JSON.parse(rawText);
        const validated = AdviceResponseSchema.parse(parsed);

        return {
          advice: validated,
          source: 'gemini',
          modelUsed: modelName,
          isFallback: false,
        };
      } catch (err) {
        console.warn(`[GeminiService] Attempt ${attempt + 1} failed:`, err);
        if (attempt === 1) {
          // Fall back gracefully to rule-based engine
          const fallbackAdvice = generateRuleBasedAdvice(airSnapshot, profile, language);
          return {
            advice: fallbackAdvice,
            source: 'rule-based',
            isFallback: true,
          };
        }
      }
    }

    const fallbackAdvice = generateRuleBasedAdvice(airSnapshot, profile, language);
    return {
      advice: fallbackAdvice,
      source: 'rule-based',
      isFallback: true,
    };
  }

  async answerFollowUp(
    question: string,
    airSnapshot: AirSnapshot,
    profile: HouseholdProfile,
    language: 'en' | 'hi' = 'en'
  ): Promise<FollowUpResponse> {
    const { client, modelName } = this.getClientAndModel();

    if (!client) {
      return {
        answer:
          language === 'hi'
            ? `वर्तमान में AQI ${airSnapshot.aqi} (${airSnapshot.category}) है। PM2.5 स्तर ${airSnapshot.pm25} µg/m³ पर अत्यधिक है। बाहरी गतिविधियों को सीमित रखें और N95 मास्क पहनें।`
            : `With current AQI at ${airSnapshot.aqi} (${airSnapshot.category}) and PM2.5 at ${airSnapshot.pm25} µg/m³, outdoor vigorous exertion is discouraged. Reschedule prolonged workouts indoors.`,
        groundingFact: `Verified CPCB AQI: ${airSnapshot.aqi}, PM2.5: ${airSnapshot.pm25} µg/m³`,
        cautionNotice:
          language === 'hi'
            ? 'यह सामान्य मार्गदर्शन है। किसी भी स्वास्थ्य तकलीफ में तुरंत डॉक्टर से संपर्क करें।'
            : 'General environmental guidance. Consult a doctor for any persistent symptoms.',
      };
    }

    const prompt = buildFollowUpPrompt(question, airSnapshot, profile, language);

    try {
      const response = await client.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction: SAANS_SAATHI_SYSTEM_PROMPT,
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              groundingFact: { type: Type.STRING },
              cautionNotice: { type: Type.STRING },
            },
            required: ['answer', 'groundingFact', 'cautionNotice'],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) throw new Error('Empty response');
      const parsed = JSON.parse(raw);
      return FollowUpResponseSchema.parse(parsed);
    } catch (err) {
      console.warn('[GeminiService] Follow-up failed, returning grounded fallback:', err);
      return {
        answer:
          language === 'hi'
            ? `आज ${airSnapshot.location} में AQI ${airSnapshot.aqi} (${airSnapshot.category}) है। हवा में PM2.5 की मात्रा अधिक होने के कारण बाहरी खुले संपर्क से बचें।`
            : `In ${airSnapshot.location}, the verified AQI is ${airSnapshot.aqi} (${airSnapshot.category}). High particulate density poses acute respiratory load; limit outdoor exposure.`,
        groundingFact: `Verified AQI: ${airSnapshot.aqi}, Station: ${airSnapshot.stationName}`,
        cautionNotice:
          language === 'hi'
            ? 'स्वास्थ्य सुरक्षा के लिए मास्क पहनें और लक्षण होने पर चिकित्सक से मिलें।'
            : 'Wear an N95 respirator outdoors and consult a doctor if you feel shortness of breath.',
      };
    }
  }
}

export const geminiService = new GeminiService();
