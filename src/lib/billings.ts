import type { ObservationData, Stamp } from './types';

/** Local preview of the stamp for a single observation (the server computes the full chart). */
export function previewStamp(o: ObservationData): Stamp {
  if (o.bleeding === 'LIGHT' || o.bleeding === 'MODERATE' || o.bleeding === 'HEAVY') return 'RED';
  if (o.bleeding === 'SPOTTING') return 'SPOTTING';
  if (o.sensation !== 'DRY' || o.mucus !== 'NONE') return 'WHITE';
  return 'GREEN';
}

export const EMPTY_OBSERVATION: ObservationData = {
  bleeding: 'NONE',
  sensation: 'DRY',
  mucus: 'NONE',
  peak: false,
  intercourse: false,
  notes: '',
  sensationText: '',
  mucusText: '',
  symbol: null,
  startsCycle: false,
};

import { buildCycles, DRY_BIP, type ObservationInput } from './billings-engine';
import type { CycleDay, CyclesResponse } from './types';

/**
 * Interprets `date` as if `form` were saved: rebuilds the chart from the cached observations
 * with the same rules engine as the server, so the rule and stamp update live.
 */
export function previewDay(data: CyclesResponse | undefined, date: string, form: ObservationData | null, today: string): CycleDay | null {
  const observations: ObservationInput[] = [];
  for (const cycle of data?.cycles ?? [])
    for (const d of cycle.days) if (d.observation && d.date !== date) observations.push(d.observation);
  // null = nothing filled in yet: the day is interpreted as not recorded
  if (form) observations.push({ ...form, date, notes: form.notes ?? null });
  const cycles = buildCycles(observations, today > date ? today : date, data?.bip ?? DRY_BIP);
  for (const c of cycles) {
    const day = c.days.find((d) => d.date === date);
    if (day) return day as CycleDay;
  }
  return null;
}
