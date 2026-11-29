import { Type } from '@google/genai';

export const ADVICE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    riskLevel: { type: Type.STRING, enum: ['Low', 'Moderate', 'High', 'Severe', 'Hazardous'] },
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
    'headline', 'riskLevel', 'dailyRoutine', 'indoorAir', 'sustainableAlternatives',
    'profileSpecificNotes', 'whatToWatch', 'healthDisclaimer', 'cleanAirScore',
  ],
};

export const FOLLOWUP_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING },
    groundingFact: { type: Type.STRING },
    cautionNotice: { type: Type.STRING },
  },
  required: ['answer', 'groundingFact', 'cautionNotice'],
};
