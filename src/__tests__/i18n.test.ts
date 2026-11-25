import { describe, expect, it } from 'vitest';
import en from '../i18n/locales/en';
import es from '../i18n/locales/es';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
}

describe('translations', () => {
  it('English and Spanish have exactly the same keys', () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });

  it('has no empty strings', () => {
    const empty = (obj: object): boolean => Object.values(obj).some((v) => (typeof v === 'object' ? empty(v) : !String(v).trim()));
    expect(empty(en)).toBe(false);
    expect(empty(es)).toBe(false);
  });
});
