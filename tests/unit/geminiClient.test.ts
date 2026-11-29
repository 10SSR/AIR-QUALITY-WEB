import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GeminiService } from '@/lib/advice/geminiService';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile } from '@/types/advice';

const mockSnapshot: AirSnapshot = {
  location: 'Delhi Anand Vihar',
  lat: 28.64,
  lon: 77.31,
  pm25: 320,
  pm10: 460,
  aqi: 440,
  category: 'Severe',
  dominantPollutant: 'PM2.5',
  dataType: 'measured',
  source: 'CPCB CAAQMS',
  stationName: 'Anand Vihar',
  observedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  forecastHourly: [],
};

const mockProfile: HouseholdProfile = {
  hasChildren: true,
  hasInfants: false,
  hasSeniors: true,
  hasPregnant: false,
  hasRespiratoryOrHeartCondition: false,
  isAthleteOrOutdoorWorker: false,
  isDailyCommuter: true,
  isStudent: false,
  commuteMode: 'metro',
  hasAirPurifier: true,
  purifierRoomSizeSqFt: 180,
  hasBalconyOrPlants: true,
  language: 'en',
};

const mockValidAdvice = {
  headline: 'Severe Air Alert: Remain indoors and operate air filtration continuously.',
  riskLevel: 'Hazardous',
  dailyRoutine: [
    {
      action: 'Reschedule morning jog to noon',
      why: 'Nocturnal temperature inversion concentrates pollutants at surface level.',
      impact: 'Significantly reduces peak PM2.5 inhalation.',
      whenToDo: '12:00 PM - 3:00 PM',
    },
  ],
  indoorAir: [
    {
      action: 'Keep HEPA purifiers running in bedrooms',
      why: 'Continuous recirculating filtration cleans settled ultra-fine particles.',
      impact: 'Reduces indoor PM2.5 by over 70%.',
    },
  ],
  sustainableAlternatives: [
    {
      action: 'Opt for Delhi Metro instead of open two-wheeler',
      why: 'Reduces tailpipe smoke exposure at breathing height.',
      impact: 'Protects respiratory airways during transit.',
    },
  ],
  profileSpecificNotes: [
    {
      memberType: 'Children',
      advice: 'Keep children engaged in indoor activities.',
    },
  ],
  whatToWatch: 'Watch for low wind speeds maintaining smog cover.',
  healthDisclaimer: 'Environmental health risk mitigation advice, not medical consultation.',
  cleanAirScore: 68,
};

describe('GeminiService - Mocked GenAI SDK Flows', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv, GEMINI_API_KEY: 'test-fake-key' };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('successfully generates structured advice when Gemini API returns valid JSON', async () => {
    const service = new GeminiService();

    // Mock internal client generateContent
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify(mockValidAdvice),
    });

    // Inject mock into service
    (service as any).getClientAndModel = () => ({
      client: { models: { generateContent: mockGenerateContent } },
      modelName: 'gemini-2.5-flash',
    });

    const res = await service.getPersonalizedAdvice(mockSnapshot, mockProfile, 'en');

    expect(res.source).toBe('gemini');
    expect(res.isFallback).toBe(false);
    expect(res.modelUsed).toBe('gemini-2.5-flash');
    expect(res.advice.riskLevel).toBe('Hazardous');
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });

  it('retries once upon invalid JSON and falls back gracefully to rule-based engine', async () => {
    const service = new GeminiService();

    const mockGenerateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: 'Not JSON at all' })
      .mockResolvedValueOnce({ text: 'Still invalid response' });

    (service as any).getClientAndModel = () => ({
      client: { models: { generateContent: mockGenerateContent } },
      modelName: 'gemini-2.5-flash',
    });

    const res = await service.getPersonalizedAdvice(mockSnapshot, mockProfile, 'en');

    expect(res.source).toBe('rule-based');
    expect(res.isFallback).toBe(true);
    expect(res.advice.riskLevel).toBe('Hazardous');
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it('answers follow-up questions when Gemini returns structured answer', async () => {
    const service = new GeminiService();

    const mockAnswer = {
      answer: 'Playing cricket outdoors at 5 PM is unsafe given current Severe AQI of 440.',
      groundingFact: 'Current PM2.5 is 320 µg/m³ (21x WHO limit).',
      cautionNotice: 'Consult your pediatrician for asthma guidance.',
    };

    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify(mockAnswer),
    });

    (service as any).getClientAndModel = () => ({
      client: { models: { generateContent: mockGenerateContent } },
      modelName: 'gemini-2.5-flash',
    });

    const res = await service.answerFollowUp(
      'Is it safe for my 7-year-old to play cricket at 5 pm?',
      mockSnapshot,
      mockProfile,
      'en'
    );

    expect(res.answer).toContain('cricket outdoors');
    expect(res.groundingFact).toContain('320');
  });

  it('falls back to safe response when follow-up API call throws network error', async () => {
    const service = new GeminiService();

    const mockGenerateContent = vi.fn().mockRejectedValue(new Error('Network timeout'));

    (service as any).getClientAndModel = () => ({
      client: { models: { generateContent: mockGenerateContent } },
      modelName: 'gemini-2.5-flash',
    });

    const res = await service.answerFollowUp('Is it safe?', mockSnapshot, mockProfile, 'en');

    expect(res.answer).toContain('440');
    expect(res.answer).toContain('Severe');
    expect(res.cautionNotice).toContain('doctor');
  });
});
