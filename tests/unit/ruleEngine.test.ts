import { describe, it, expect } from 'vitest';
import { generateRuleBasedAdvice } from '@/lib/advice/ruleEngine';
import { AdviceResponseSchema } from '@/types/advice';
import { DEMO_SNAPSHOTS } from '@/lib/aqi/demoData';

describe('Deterministic Rule-Based Advice Fallback Engine', () => {
  const profile = {
    hasChildren: true,
    hasInfants: false,
    hasSeniors: true,
    hasPregnant: false,
    hasRespiratoryOrHeartCondition: true,
    isAthleteOrOutdoorWorker: false,
    isDailyCommuter: true,
    isStudent: false,
    commuteMode: 'metro' as const,
    hasAirPurifier: true,
    purifierRoomSizeSqFt: 200,
    hasBalconyOrPlants: true,
    language: 'en' as const,
  };

  it('generates valid structured advice conforming to AdviceResponseSchema in English', () => {
    const advice = generateRuleBasedAdvice(DEMO_SNAPSHOTS.delhi, profile, 'en');
    
    // Strict Zod validation
    const parsed = AdviceResponseSchema.safeParse(advice);
    expect(parsed.success).toBe(true);
    expect(advice.riskLevel).toBe('Hazardous');
    expect(advice.dailyRoutine.length).toBeGreaterThanOrEqual(2);
    expect(advice.indoorAir.length).toBeGreaterThanOrEqual(2);
    expect(advice.sustainableAlternatives.length).toBeGreaterThanOrEqual(2);
    expect(advice.profileSpecificNotes.length).toBeGreaterThanOrEqual(1);
    expect(advice.healthDisclaimer).toContain('does not constitute medical diagnosis');
  });

  it('generates valid structured advice in Hindi (Devanagari)', () => {
    const adviceHi = generateRuleBasedAdvice(DEMO_SNAPSHOTS.patna, profile, 'hi');
    const parsed = AdviceResponseSchema.safeParse(adviceHi);
    
    expect(parsed.success).toBe(true);
    expect(adviceHi.headline).toContain('AQI');
    expect(adviceHi.healthDisclaimer).toContain('चिकित्सीय परामर्श');
  });

  it('adapts when no air purifier is owned by suggesting DIY Corsi-Rosenthal / box fan', () => {
    const noPurifierProfile = { ...profile, hasAirPurifier: false };
    const advice = generateRuleBasedAdvice(DEMO_SNAPSHOTS.delhi, noPurifierProfile, 'en');
    
    const diyAdvice = advice.indoorAir.find((a) => a.action.toLowerCase().includes('box-fan') || a.action.toLowerCase().includes('merv'));
    expect(diyAdvice).toBeDefined();
    expect(diyAdvice?.why).toContain('pleated MERV-13');
  });
});
