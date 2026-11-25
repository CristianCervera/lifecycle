import { describe, expect, it } from 'vitest';
import { suggestMucus, suggestSensation } from '../lib/suggest';

describe('suggestSensation', () => {
  it.each([
    ['Seca, me pica un poco', 'DRY'],
    ['Áspera', 'DRY'],
    ['no siento nada', 'DRY'],
    ['Un poco húmeda', 'MOIST'],
    ['Mojada toda la tarde', 'WET'],
    ['muy resbaladiza, como lubricada', 'SLIPPERY'],
    ['DESLIZANTE', 'SLIPPERY'],
    ['felt dry and itchy', 'DRY'],
    ['damp', 'MOIST'],
    ['quite wet', 'WET'],
    ['slippery and smooth', 'SLIPPERY'],
  ])('«%s» → %s', (text, expected) => {
    expect(suggestSensation(text)).toBe(expected);
  });

  it('keeps the most fertile sign of the day', () => {
    expect(suggestSensation('Por la mañana seca, por la tarde resbaladiza')).toBe('SLIPPERY');
    expect(suggestSensation('húmeda y luego mojada')).toBe('WET');
  });

  it('ignores negated words', () => {
    expect(suggestSensation('no está mojada, solo húmeda')).toBe('MOIST');
    expect(suggestSensation('not wet, just damp')).toBe('MOIST');
  });

  it('returns null when nothing is recognised', () => {
    expect(suggestSensation('')).toBeNull();
    expect(suggestSensation('normal')).toBeNull();
  });
});

describe('suggestMucus', () => {
  it.each([
    ['no he visto nada', 'NONE'],
    ['pegajoso, se rompe', 'STICKY'],
    ['espeso y amarillento', 'STICKY'],
    ['cremoso, como loción', 'CREAMY'],
    ['blanquecino', 'CREAMY'],
    ['turbio y se estira un poco', 'CLOUDY_STRETCHY'],
    ['como clara de huevo', 'CLEAR_STRETCHY'],
    ['transparente y elástico', 'CLEAR_STRETCHY'],
    ['sticky', 'STICKY'],
    ['like lotion', 'CREAMY'],
    ['cloudy, stretches a little', 'CLOUDY_STRETCHY'],
    ['like raw egg white', 'CLEAR_STRETCHY'],
    ['grumoso, como migas', 'CRUMBLY'],
    ['pastoso', 'CRUMBLY'],
    ['turbio, no se estira', 'CLOUDY'],
    ['opaco', 'CLOUDY'],
    ['líquido, como agua', 'WATERY'],
    ['transparente pero no se estira', 'CLEAR'],
    ['con restos de sangre marrón', 'BLOOD_TINGED'],
    ['brownish, some blood', 'BLOOD_TINGED'],
    ['watery', 'WATERY'],
    ['clear and stretchy', 'CLEAR_STRETCHY'],
  ])('«%s» → %s', (text, expected) => {
    expect(suggestMucus(text)).toBe(expected);
  });

  it('keeps the most fertile sign of the day', () => {
    expect(suggestMucus('pegajoso por la mañana y transparente por la noche')).toBe('CLEAR');
    expect(suggestMucus('pegajoso por la mañana, transparente y elástico por la noche')).toBe('CLEAR_STRETCHY');
  });

  it('ignores negated words', () => {
    expect(suggestMucus('no es transparente, es cremoso')).toBe('CREAMY');
  });
});

describe('categoriesFromSymbol', () => {
  it('reads the chosen stamp when the text is not recognised', async () => {
    const { categoriesFromSymbol } = await import('../lib/suggest');
    expect(categoriesFromSymbol('PEAK')).toEqual({ sensation: 'SLIPPERY', mucus: 'CLEAR_STRETCHY' });
    expect(categoriesFromSymbol('FERTILE')).toEqual({ sensation: 'WET', mucus: 'CLOUDY_STRETCHY' });
    expect(categoriesFromSymbol('DISCHARGE_2')).toEqual({ sensation: 'MOIST', mucus: 'STICKY' });
    expect(categoriesFromSymbol('PEAK_DRY_1')).toEqual({ sensation: 'DRY', mucus: 'NONE' });
    expect(categoriesFromSymbol(null)).toBeNull();
  });
});
