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
};
