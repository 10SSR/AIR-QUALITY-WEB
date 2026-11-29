import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateRuleBasedAdvice } from '@/lib/advice/ruleEngine';
import { GeminiService } from '@/lib/advice/geminiService';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile } from '@/types/advice';

const mockSnapshot: AirSnapshot = {
  location: 'Delhi NCR',
  lat: 28.61,
  lon: 77.23,
  pm25: 280,
  pm10: 420,
  aqi: 418,
  category: 'Severe',
  dominantPollutant: 'PM2.5',
  dataType: 'measured',
  source: 'CPCB',
  stationName: 'Anand Vihar',
  observedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  forecastHourly: [],
};

const baseProfile: HouseholdProfile = {
  hasChildren: true,
  hasInfants: true,
  hasSeniors: true,
  hasPregnant: true,
  hasRespiratoryOrHeartCondition: true,
  isAthleteOrOutdoorWorker: true,
  isDailyCommuter: true,
  isStudent: true,
  commuteMode: 'metro',
  hasAirPurifier: true,
  purifierRoomSizeSqFt: 200,
  hasBalconyOrPlants: true,
  language: 'en',
};

describe('Rule Engine & Clinical Advice Generation', () => {
  it('generates severe hazard advice in English with purifier', () => {
    const res = generateRuleBasedAdvice(mockSnapshot, baseProfile, 'en');
    expect(res.riskLevel).toBe('Hazardous');
    expect(res.cleanAirScore).toBe(65);
    expect(res.headline).toContain('Severe Air Emergency');
    expect(res.dailyRoutine.length).toBeGreaterThanOrEqual(3);
    expect(res.indoorAir.length).toBe(3);
    expect(res.sustainableAlternatives.length).toBe(3);
    expect(res.profileSpecificNotes.length).toBeGreaterThan(0);
    expect(res.healthDisclaimer).toContain('medical diagnosis');
  });

  it('generates Hindi advice correctly across all sections', () => {
    const res = generateRuleBasedAdvice(mockSnapshot, baseProfile, 'hi');
    expect(res.headline).toContain('गंभीर वायु गुणवत्ता');
    expect(res.healthDisclaimer).toContain('चिकित्सीय परामर्श');
    expect(res.profileSpecificNotes[0]?.advice).toContain('बच्चों');
  });

  it('evaluates clean air score accurately when purifier is absent', () => {
    const noPurifierProfile = { ...baseProfile, hasAirPurifier: false };
    const severeRes = generateRuleBasedAdvice(mockSnapshot, noPurifierProfile, 'en');
    expect(severeRes.cleanAirScore).toBe(45);

    const moderateSnapshot = { ...mockSnapshot, aqi: 150, category: 'Moderate' as const };
    const modRes = generateRuleBasedAdvice(moderateSnapshot, noPurifierProfile, 'en');
    expect(modRes.cleanAirScore).toBe(85);
    expect(modRes.riskLevel).toBe('Moderate');
  });

  it('provides general household notes when no vulnerable members are selected', () => {
    const emptyProfile: HouseholdProfile = {
      hasChildren: false,
      hasInfants: false,
      hasSeniors: false,
      hasPregnant: false,
      hasRespiratoryOrHeartCondition: false,
      isAthleteOrOutdoorWorker: false,
      isDailyCommuter: false,
      isStudent: false,
      commuteMode: 'walk',
      hasAirPurifier: false,
      purifierRoomSizeSqFt: 100,
      hasBalconyOrPlants: false,
      language: 'en',
    };
    const res = generateRuleBasedAdvice(mockSnapshot, emptyProfile, 'en');
    expect(res.profileSpecificNotes[0]?.memberType).toBe('General Household');
  });
});

describe('GeminiService - LLM Integration and Graceful Degradation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.GEMINI_API_KEY;
  });

  it('falls back to rule-based engine immediately when GEMINI_API_KEY is not set', async () => {
    const service = new GeminiService();
    const result = await service.getPersonalizedAdvice(mockSnapshot, baseProfile, 'en');
    expect(result.source).toBe('rule-based');
    expect(result.isFallback).toBe(true);
    expect(result.advice.riskLevel).toBe('Hazardous');
  });

  it('provides safe canned answer for follow-up when GEMINI_API_KEY is absent', async () => {
    const service = new GeminiService();
    const resEn = await service.answerFollowUp('Is it safe outside?', mockSnapshot, baseProfile, 'en');
    expect(resEn.answer).toContain('418');
    expect(resEn.answer).toContain('Severe');
    expect(resEn.groundingFact).toContain('418');

    const resHi = await service.answerFollowUp('क्या बाहर जाना ठीक है?', mockSnapshot, baseProfile, 'hi');
    expect(resHi.answer).toContain('418');
    expect(resHi.cautionNotice).toContain('डॉक्टर');
  });
});
