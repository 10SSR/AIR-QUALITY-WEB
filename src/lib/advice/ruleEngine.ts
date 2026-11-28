import { AirSnapshot } from '@/types/air';
import { HouseholdProfile, AdviceResponse } from '@/types/advice';
import {
  getRuleHeadline,
  getDailyRoutineAdvice,
  getIndoorAirAdvice,
  getSustainableAlternatives,
  getProfileNotes,
} from './ruleTemplates';

/**
 * Calculates the qualitative risk level based on Indian NAQI value.
 *
 * @param aqi - The computed Indian National AQI value
 * @returns Risk level category string
 */
function calculateRiskLevel(aqi: number): AdviceResponse['riskLevel'] {
  if (aqi > 400) return 'Hazardous';
  if (aqi > 300) return 'Severe';
  if (aqi > 200) return 'High';
  if (aqi > 100) return 'Moderate';
  return 'Low';
}

/**
 * Computes an indicative Clean Air Score (0-100) for a household based on
 * outdoor exposure and mitigation measures like HEPA purifiers.
 *
 * @param aqi - Ambient AQI
 * @param hasAirPurifier - Whether household has an active air purifier
 * @returns Numeric score between 0 and 100
 */
function calculateCleanAirScore(aqi: number, hasAirPurifier: boolean): number {
  if (aqi > 400) return hasAirPurifier ? 65 : 45;
  if (aqi > 300) return hasAirPurifier ? 72 : 55;
  if (aqi > 200) return hasAirPurifier ? 80 : 65;
  return 85;
}

/**
 * Deterministic Rule-Based Advice Engine.
 * Serves as clinical/environmental fallback when Gemini API key is absent, rate-limited,
 * or network fails. Provides fully structured recommendations aligned with CPCB guidelines.
 *
 * @param snapshot - The verified live or fallback air quality snapshot
 * @param profile - The user's household vulnerability profile
 * @param language - Target language ('en' | 'hi')
 * @returns Complete AdviceResponse matching Zod validation schema
 */
export function generateRuleBasedAdvice(
  snapshot: AirSnapshot,
  profile: HouseholdProfile,
  language: 'en' | 'hi' = 'en'
): AdviceResponse {
  const isHi = language === 'hi';
  const aqi = snapshot.aqi;

  const riskLevel = calculateRiskLevel(aqi);
  const cleanAirScore = calculateCleanAirScore(aqi, profile.hasAirPurifier);
  const headline = getRuleHeadline(aqi, isHi);
  const dailyRoutine = getDailyRoutineAdvice(aqi, isHi);
  const indoorAir = getIndoorAirAdvice(profile.hasAirPurifier, isHi);
  const sustainableAlternatives = getSustainableAlternatives(isHi);
  const profileSpecificNotes = getProfileNotes(profile, isHi);

  const whatToWatch = isHi
    ? 'अगले 24 घंटों में हवा की गति और तापमान पर नजर रखें। यदि हवा शांत रहती है तो स्मॉग बढ़ सकता है।'
    : 'Monitor wind velocity and overnight temperatures. Low surface wind (<5 km/h) and nocturnal cooling will maintain high surface particulate trapping.';

  const healthDisclaimer = isHi
    ? 'यह जानकारी केवल पर्यावरण जागरूकता और बचाव के लिए है, चिकित्सीय परामर्श नहीं। किसी भी स्वास्थ्य समस्या में डॉक्टर से परामर्श लें।'
    : 'This guidance is for environmental health risk mitigation only and does not constitute medical diagnosis or advice. Consult a licensed physician for any respiratory symptoms.';

  return {
    headline,
    riskLevel,
    dailyRoutine,
    indoorAir,
    sustainableAlternatives,
    profileSpecificNotes,
    whatToWatch,
    healthDisclaimer,
    cleanAirScore,
  };
}
