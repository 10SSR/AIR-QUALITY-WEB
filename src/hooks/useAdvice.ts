'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile, AdviceResponse } from '@/types/advice';
import { Language } from '@/lib/i18n/translations';
import { generateRuleBasedAdvice } from '@/lib/advice/ruleEngine';

async function requestAdviceFromApi(
  snapshot: AirSnapshot,
  userProfile: HouseholdProfile,
  currentLang: Language,
  signal: AbortSignal
): Promise<{ advice: AdviceResponse; source: 'gemini' | 'rule-based' }> {
  const res = await fetch('/api/advice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ airSnapshot: snapshot, profile: userProfile, language: currentLang }),
    signal,
  });
  if (!res.ok) throw new Error('Advice service unavailable');
  return res.json();
}

export function useAdvice() {
  const [adviceData, setAdviceData] = useState<AdviceResponse | null>(null);
  const [adviceSource, setAdviceSource] = useState<'gemini' | 'rule-based'>('gemini');
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => () => abortRef.current?.abort(), []);

  const fetchAdvice = useCallback(
    async (snapshot: AirSnapshot, userProfile: HouseholdProfile, currentLang: Language) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestIdRef.current;

      setIsLoadingAdvice(true);
      try {
        const result = await requestAdviceFromApi(snapshot, userProfile, currentLang, controller.signal);
        if (reqId !== requestIdRef.current) return;
        setAdviceData(result.advice);
        setAdviceSource(result.source);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || reqId !== requestIdRef.current) return;
        setAdviceData(generateRuleBasedAdvice(snapshot, userProfile, currentLang));
        setAdviceSource('rule-based');
      } finally {
        if (reqId === requestIdRef.current) setIsLoadingAdvice(false);
      }
    },
    []
  );

  return { adviceData, adviceSource, isLoadingAdvice, fetchAdvice };
}
