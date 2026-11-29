import { z } from 'zod';
import { AirSnapshotSchema } from './air';

export const HouseholdProfileSchema = z.object({
  hasChildren: z.boolean().default(false),
  hasInfants: z.boolean().default(false),
  hasSeniors: z.boolean().default(false),
  hasPregnant: z.boolean().default(false),
  hasRespiratoryOrHeartCondition: z.boolean().default(false),
  isAthleteOrOutdoorWorker: z.boolean().default(false),
  isDailyCommuter: z.boolean().default(false),
  isStudent: z.boolean().default(false),
  commuteMode: z.enum(['walk', 'two-wheeler', 'car', 'metro', 'bus', 'work-from-home']).default('metro'),
  hasAirPurifier: z.boolean().default(false),
  purifierRoomSizeSqFt: z.number().optional().default(150),
  hasBalconyOrPlants: z.boolean().default(false),
  language: z.enum(['en', 'hi']).default('en'),
});

export type HouseholdProfile = z.infer<typeof HouseholdProfileSchema>;

export const DailyRoutineItemSchema = z.object({
  action: z.string().describe('Clear, actionable step for daily schedule/commute'),
  why: z.string().describe('Scientific rationale referencing PM2.5/PM10 concentrations and biological impact'),
  impact: z.string().describe('Qualitative or hedged health/exposure impact'),
  whenToDo: z.string().describe('Exact recommended time window or trigger today'),
});

export const IndoorAirItemSchema = z.object({
  action: z.string().describe('Actionable indoor air quality measure'),
  why: z.string().describe('Detailed explanation of why this step works and common pitfalls'),
  impact: z.string().describe('Qualitative reduction in indoor toxic exposure'),
});

export const SustainableAlternativeItemSchema = z.object({
  action: z.string().describe('Community or individual sustainable choice reducing emissions'),
  why: z.string().describe('How this breaks the winter smog cycle in Indian urban clusters'),
  impact: z.string().describe('Community-level air quality and long-term emission mitigation'),
});

export const ProfileSpecificNoteSchema = z.object({
  memberType: z.string().describe('Household member category (e.g. Children, Elderly, Commuter, Heart Patient)'),
  advice: z.string().describe('Personalised health protective instruction'),
});

export const AdviceResponseSchema = z.object({
  headline: z.string().describe('Calm, plain-language 1-sentence verdict on today’s air status'),
  riskLevel: z.enum(['Low', 'Moderate', 'High', 'Severe', 'Hazardous']),
  dailyRoutine: z.array(DailyRoutineItemSchema),
  indoorAir: z.array(IndoorAirItemSchema),
  sustainableAlternatives: z.array(SustainableAlternativeItemSchema),
  profileSpecificNotes: z.array(ProfileSpecificNoteSchema),
  whatToWatch: z.string().describe('Forecast or weather changes in the next 24h that would alter this plan'),
  healthDisclaimer: z.string().describe('Brief non-diagnostic medical disclaimer'),
  cleanAirScore: z.number().min(0).max(100).describe('Illustrative estimate score for following the guidance (0-100)'),
});

export type AdviceResponse = z.infer<typeof AdviceResponseSchema>;

export const FollowUpRequestSchema = z
  .object({
    question: z.string().min(3).max(300),
    airSnapshot: AirSnapshotSchema,
    profile: HouseholdProfileSchema,
    language: z.enum(['en', 'hi']).default('en'),
  })
  .strict();

export const FollowUpResponseSchema = z.object({
  answer: z.string(),
  groundingFact: z.string(),
  cautionNotice: z.string(),
});

export type FollowUpResponse = z.infer<typeof FollowUpResponseSchema>;
