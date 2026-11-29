import { GoogleGenAI } from '@google/genai';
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
import { ADVICE_RESPONSE_SCHEMA, FOLLOWUP_RESPONSE_SCHEMA } from './geminiSchema';

function hasDisallowedMatch(text: string, regex: RegExp, allowed: number[]): boolean {
  for (const m of text.matchAll(regex)) {
    const val = Number(m[1]);
    if (Number.isFinite(val) && !allowed.some((t) => Math.abs(t - val) <= 2)) return true;
  }
  return false;
}

/**
 * Scans LLM output for explicit AQI/PM2.5/PM10 figures that contradict
 * the verified snapshot (ignoring WHO guideline values 5, 15, 45).
 */
export function hasHallucinatedAirNumbers(text: string, snapshot: AirSnapshot): boolean {
  const allowedAqi = [snapshot.aqi, ...snapshot.forecastHourly.map((f) => f.aqi)];
  const allowedPm25 = [5, 15, ...(snapshot.pm25 !== null ? [snapshot.pm25] : [])];
  const allowedPm10 = [15, 45, ...(snapshot.pm10 !== null ? [snapshot.pm10] : [])];

  return (
    hasDisallowedMatch(text, /\bAQI\s*(?:of|is|at|:|=|around|near)?\s*(\d{2,4})\b/gi, allowedAqi) ||
    hasDisallowedMatch(text, /\bPM2\.?5\s*(?:of|is|at|:|=|concentration|level)?\s*(\d{1,4})\s*(?:µg|ug)/gi, allowedPm25) ||
    hasDisallowedMatch(text, /\bPM10\s*(?:of|is|at|:|=|concentration|level)?\s*(\d{1,4})\s*(?:µg|ug)/gi, allowedPm10)
  );
}

export interface AdviceResult {
  advice: AdviceResponse;
  source: 'gemini' | 'rule-based';
  modelUsed?: string;
  isFallback: boolean;
}

function buildFallbackResult(snapshot: AirSnapshot, profile: HouseholdProfile, language: 'en' | 'hi'): AdviceResult {
  return { advice: generateRuleBasedAdvice(snapshot, profile, language), source: 'rule-based', isFallback: true };
}

function buildFollowUpFallback(snapshot: AirSnapshot, language: 'en' | 'hi', isMissingClient: boolean): FollowUpResponse {
  const pm25Text = snapshot.pm25 !== null ? `${snapshot.pm25} µg/m³` : 'not reported';
  if (isMissingClient) {
    return {
      answer: language === 'hi'
        ? `वर्तमान में AQI ${snapshot.aqi} (${snapshot.category}) है। PM2.5 स्तर ${pm25Text} है। बाहरी गतिविधियों को सीमित रखें और N95 मास्क पहनें।`
        : `With current AQI at ${snapshot.aqi} (${snapshot.category}) and PM2.5 at ${pm25Text}, outdoor vigorous exertion is discouraged. Reschedule prolonged workouts indoors.`,
      groundingFact: `Verified CPCB AQI: ${snapshot.aqi}, PM2.5: ${pm25Text}`,
      cautionNotice: language === 'hi'
        ? 'यह सामान्य मार्गदर्शन है। किसी भी स्वास्थ्य तकलीफ में तुरंत डॉक्टर से संपर्क करें।'
        : 'General environmental guidance. Consult a doctor for any persistent symptoms.',
    };
  }
  return {
    answer: language === 'hi'
      ? `आज ${snapshot.location} में AQI ${snapshot.aqi} (${snapshot.category}) है। हवा में PM2.5 की मात्रा अधिक होने के कारण बाहरी खुले संपर्क से बचें।`
      : `In ${snapshot.location}, the verified AQI is ${snapshot.aqi} (${snapshot.category}). High particulate density poses acute respiratory load; limit outdoor exposure.`,
    groundingFact: `Verified AQI: ${snapshot.aqi}, Station: ${snapshot.stationName}`,
    cautionNotice: language === 'hi'
      ? 'स्वास्थ्य सुरक्षा के लिए मास्क पहनें और लक्षण होने पर चिकित्सक से मिलें।'
      : 'Wear an N95 respirator outdoors and consult a doctor if you feel shortness of breath.',
  };
}

export class GeminiService {
  private getClientAndModel(): { client: GoogleGenAI | null; modelName: string } {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    return apiKey ? { client: new GoogleGenAI({ apiKey }), modelName } : { client: null, modelName };
  }

  private async requestStructuredAdvice(client: GoogleGenAI, modelName: string, userPrompt: string): Promise<AdviceResponse> {
    const response = await client.models.generateContent({
      model: modelName,
      contents: userPrompt,
      config: {
        systemInstruction: SAANS_SAATHI_SYSTEM_PROMPT,
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: ADVICE_RESPONSE_SCHEMA,
      },
    });
    const rawText = response.text?.trim();
    if (!rawText) throw new Error('Empty response from Gemini');
    return AdviceResponseSchema.parse(JSON.parse(rawText));
  }

  async getPersonalizedAdvice(
    airSnapshot: AirSnapshot,
    profile: HouseholdProfile,
    language: 'en' | 'hi' = 'en'
  ): Promise<AdviceResult> {
    const { client, modelName } = this.getClientAndModel();
    if (!client) return buildFallbackResult(airSnapshot, profile, language);

    const userPrompt = buildAdvicePrompt({
      airSnapshot,
      profile,
      whoRatio: getWHORatio(airSnapshot.pm25 ?? 0, airSnapshot.pm10 ?? 0),
      bestOutdoorWindow: findBestOutdoorWindow(airSnapshot.forecastHourly),
      language,
    });

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const validated = await this.requestStructuredAdvice(client, modelName, userPrompt);
        const text = [validated.headline, validated.whatToWatch, ...validated.dailyRoutine.map((i) => `${i.action} ${i.why}`), ...validated.indoorAir.map((i) => `${i.action} ${i.why}`)].join(' ');
        if (hasHallucinatedAirNumbers(text, airSnapshot)) {
          console.warn('[GeminiService] Output guard triggered: advice contained ungrounded AQI/PM figures, falling back to rule-based advice.');
          return buildFallbackResult(airSnapshot, profile, language);
        }
        return { advice: validated, source: 'gemini', modelUsed: modelName, isFallback: false };
      } catch (err) {
        console.warn(`[GeminiService] Attempt ${attempt + 1} failed:`, err);
      }
    }
    return buildFallbackResult(airSnapshot, profile, language);
  }

  async answerFollowUp(
    question: string,
    airSnapshot: AirSnapshot,
    profile: HouseholdProfile,
    language: 'en' | 'hi' = 'en'
  ): Promise<FollowUpResponse> {
    const { client, modelName } = this.getClientAndModel();
    if (!client) return buildFollowUpFallback(airSnapshot, language, true);

    try {
      const response = await client.models.generateContent({
        model: modelName,
        contents: buildFollowUpPrompt(question, airSnapshot, profile, language),
        config: {
          systemInstruction: SAANS_SAATHI_SYSTEM_PROMPT,
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: FOLLOWUP_RESPONSE_SCHEMA,
        },
      });
      const raw = response.text?.trim();
      if (!raw) throw new Error('Empty response');
      const validated = FollowUpResponseSchema.parse(JSON.parse(raw));
      if (hasHallucinatedAirNumbers(`${validated.answer} ${validated.groundingFact}`, airSnapshot)) {
        console.warn('[GeminiService] Follow-up output guard triggered: ungrounded AQI/PM figures.');
        throw new Error('Ungrounded AQI/PM figures in follow-up response');
      }
      return validated;
    } catch (err) {
      console.warn('[GeminiService] Follow-up failed, returning grounded fallback:', err);
      return buildFollowUpFallback(airSnapshot, language, false);
    }
  }
}

export const geminiService = new GeminiService();
