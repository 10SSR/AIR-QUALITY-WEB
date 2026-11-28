import { AQICategory } from '@/types/air';

export interface CategoryTheme {
  bg: string;
  badgeBg: string;
  badgeBorder: string;
  text: string;
  hex: string;
  iconName: string;
  descriptionEn: string;
  descriptionHi: string;
}

export const AQI_THEME_MAP: Record<AQICategory, CategoryTheme> = {
  Good: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
    badgeBorder: 'border-emerald-300 dark:border-emerald-700',
    text: 'text-emerald-700 dark:text-emerald-300',
    hex: '#047857', // Contrast >= 4.5:1
    iconName: 'Smile',
    descriptionEn: 'Air quality is satisfactory, poses little or no risk.',
    descriptionHi: 'हवा स्वच्छ है, सांस लेने में कोई जोखिम नहीं।',
  },
  Satisfactory: {
    bg: 'bg-teal-50 dark:bg-teal-950/40',
    badgeBg: 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300',
    badgeBorder: 'border-teal-300 dark:border-teal-700',
    text: 'text-teal-700 dark:text-teal-300',
    hex: '#0f766e', // Contrast >= 4.5:1
    iconName: 'ThumbsUp',
    descriptionEn: 'Minor breathing discomfort to sensitive people.',
    descriptionHi: 'संवेदनशील लोगों को हल्की परेशानी हो सकती है।',
  },
  Moderate: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    badgeBg: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
    badgeBorder: 'border-amber-300 dark:border-amber-700',
    text: 'text-amber-700 dark:text-amber-300',
    hex: '#b45309', // Amber-700 Contrast >= 4.5:1
    iconName: 'AlertCircle',
    descriptionEn: 'Breathing discomfort to people with lungs, asthma, and heart diseases.',
    descriptionHi: 'फेफड़े और दिल के मरीजों को सांस लेने में कठिनाई।',
  },
  Poor: {
    bg: 'bg-orange-50 dark:bg-orange-950/40',
    badgeBg: 'bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-200',
    badgeBorder: 'border-orange-300 dark:border-orange-700',
    text: 'text-orange-700 dark:text-orange-300',
    hex: '#c2410c', // Orange-700 Contrast >= 4.5:1
    iconName: 'AlertTriangle',
    descriptionEn: 'Breathing discomfort to most people on prolonged exposure.',
    descriptionHi: 'लंबे समय तक रहने पर ज्यादातर लोगों को सांस में तकलीफ।',
  },
  'Very Poor': {
    bg: 'bg-red-50 dark:bg-red-950/40',
    badgeBg: 'bg-red-100 text-red-900 dark:bg-red-900/50 dark:text-red-200',
    badgeBorder: 'border-red-300 dark:border-red-700',
    text: 'text-red-700 dark:text-red-300',
    hex: '#b91c1c', // Red-700 Contrast >= 4.5:1
    iconName: 'ShieldAlert',
    descriptionEn: 'Respiratory illness on prolonged exposure. Pronounced effect on sensitive groups.',
    descriptionHi: 'लंबे समय तक संपर्क से श्वसन संबंधी गंभीर बीमारी।',
  },
  Severe: {
    bg: 'bg-rose-50 dark:bg-purple-950/40',
    badgeBg: 'bg-purple-100 text-purple-950 dark:bg-purple-900/60 dark:text-purple-200',
    badgeBorder: 'border-purple-400 dark:border-purple-700',
    text: 'text-purple-800 dark:text-purple-300',
    hex: '#6b21a8', // Purple-800 Contrast >= 4.5:1
    iconName: 'Skull',
    descriptionEn: 'Affects healthy people and seriously impacts those with existing diseases. Emergency state.',
    descriptionHi: 'स्वस्थ लोगों पर भी गंभीर असर और मरीजों पर जानलेवा प्रभाव। आपातकालीन स्तर।',
  },
};

export function getAQITheme(category: AQICategory) {
  return AQI_THEME_MAP[category] ?? AQI_THEME_MAP.Moderate;
}
