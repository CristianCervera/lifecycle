import { describe, expect, it } from 'vitest';
import { EMPTY_OBSERVATION, previewStamp } from '../lib/billings';

describe('previewStamp', () => {
  it('maps observations to the Billings stamps', () => {
    expect(previewStamp(EMPTY_OBSERVATION)).toBe('GREEN');
    expect(previewStamp({ ...EMPTY_OBSERVATION, bleeding: 'HEAVY' })).toBe('RED');
    expect(previewStamp({ ...EMPTY_OBSERVATION, bleeding: 'SPOTTING' })).toBe('SPOTTING');
    expect(previewStamp({ ...EMPTY_OBSERVATION, sensation: 'SLIPPERY' })).toBe('WHITE');
    expect(previewStamp({ ...EMPTY_OBSERVATION, mucus: 'STICKY' })).toBe('WHITE');
  });
});
