import { useMemo } from 'react';
import { useToday } from '@/hooks/useToday';
import { evaluateMedals } from './medals/evaluateMedals.js';

export function useMedals(logs) {
  const today = useToday();
  return useMemo(() => evaluateMedals(logs, new Date(`${today}T23:59:59`)), [logs, today]);
}
