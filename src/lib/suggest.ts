import type { Mucus, Sensation } from './types';

/**
 * Suggests the option that matches what the woman wrote in her own words.
 * - Spanish and English, case and accent insensitive.
 * - Simple negations are ignored ("no está mojada", "not wet").
 * - If several signs are described, the MOST FERTILE one wins (as the method teaches:
 *   record the most fertile sign of the day).
 */

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ');

/** Ordered from most to least fertile. Patterns match the start of words. */
const SENSATION: [Sensation, RegExp[]][] = [
  ['SLIPPERY', [/\bresbal/, /\bdesliz/, /\blubric/, /\baceit/, /\bjabon/, /\bslipp/, /\bslid/, /\bsmooth/, /\boily/, /\bgreas/, /\bslick/]],
  ['WET', [/\bmojad/, /\bempapad/, /\bchorre/, /\bacuos/, /\bagua/, /\bwet\b/, /\bsoak/, /\bwatery/]],
  ['MOIST', [/\bhumed/, /\bhumid/, /\bun poco de humedad/, /\bfresc/, /\bdamp/, /\bmoist/, /\bclammy/]],
  ['DRY', [/\bsec[ao]s?\b/, /\bsequedad/, /\baspe?r/, /\bpic(or|a|ando)/, /\birrit/, /\bnada\b/, /\bno (siento|noto)/, /\bdry/, /\brough/, /\bitch/, /\bnothing/, /\bscratch/]],
];

export const NEGATION = /\b(no|ni|sin|nada de|not|no longer|without|isn t|wasn t|never)\s+(?:\S+\s+)?$/;

function firstMatch<T>(text: string, table: [T, RegExp[]][]): T | null {
  const clean = normalize(text);
  if (!clean.trim()) return null;
  for (const [value, patterns] of table) {
    for (const re of patterns) {
      const g = new RegExp(re.source, 'g');
      let m: RegExpExecArray | null;
      while ((m = g.exec(clean))) {
        // "no", "sin" … right before the word cancel it, except when the pattern itself is a negation
        const before = clean.slice(0, m.index);
        const isNegationPhrase = /^\\b(no|sin|nada)/.test(re.source) || re.source.includes('nothing') || re.source.includes('none');
        if (isNegationPhrase || !NEGATION.test(before)) return value;
      }
    }
  }
  return null;
}

export const suggestSensation = (text: string) => firstMatch(text, SENSATION);
/** Appearance features; the final option combines them (e.g. clear + stretches → clear & stretchy). */
const FEATURES: Record<string, RegExp[]> = {
  eggWhite: [/\bclara de huevo/, /\begg white/, /\bclara de huevo cruda/],
  clear: [/\btranspar/, /\bcristal/, /\bclar[oa]\b/, /\bclear/, /\btransparent/, /\bglassy/],
  stretch: [/\bestir/, /\belastic/, /\bhilo/, /\bfilament/, /\bstretch/, /\bstring/],
  watery: [/\bliquid/, /\bacuos/, /\baguad/, /\bagua\b/, /\bcomo agua/, /\bwatery/, /\brunny/, /\bwater\b/],
  cloudy: [/\bturbi/, /\bopac/, /\bcloud/, /\bopaque/, /\bmurky/],
  blood: [/\bsangr/, /\bmarron/, /\brosad/, /\bparduz/, /\bblood/, /\bbrown/, /\bpink/],
  creamy: [/\bcrem/, /\blocion/, /\bleche/, /\blechos/, /\bblanc/, /\bblanqu/, /\bcream/, /\blotion/, /\bmilk/, /\bwhite/],
  crumbly: [/\bgrum/, /\bdesmenu/, /\bpastos/, /\bmigas/, /\bcrumbl/, /\bpasty/, /\blump/, /\bclump/],
  sticky: [/\bpegajos/, /\bespes/, /\bgomos/, /\bse rompe/, /\bamarill/, /\bsticky/, /\btacky/, /\bthick/, /\bgummy/, /\bbreaks/, /\byellow/],
  none: [/\bnada\b/, /\bno (veo|hay|he visto|vi)\b/, /\bsin moco/, /\bnothing/, /\bnone\b/, /\bno mucus/, /\bdidn t see/],
};

function hasFeature(clean: string, patterns: RegExp[], negationAware = true) {
  return patterns.some((re) => {
    const g = new RegExp(re.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = g.exec(clean))) if (!negationAware || !NEGATION.test(clean.slice(0, m.index))) return true;
    return false;
  });
}

export function suggestMucus(text: string): Mucus | null {
  const clean = normalize(text);
  if (!clean.trim()) return null;
  const f = (k: string) => hasFeature(clean, FEATURES[k]!, k !== 'none');
  // From the most to the least fertile sign
  if (f('eggWhite') || (f('clear') && f('stretch'))) return 'CLEAR_STRETCHY';
  if (f('watery')) return 'WATERY';
  if (f('clear')) return 'CLEAR';
  if (f('stretch')) return 'CLOUDY_STRETCHY';
  if (f('cloudy')) return 'CLOUDY';
  if (f('blood')) return 'BLOOD_TINGED';
  if (f('creamy')) return 'CREAMY';
  if (f('crumbly')) return 'CRUMBLY';
  if (f('sticky')) return 'STICKY';
  if (f('none')) return 'NONE';
  return null;
}

/**
 * When the description is not recognised, the stamp chosen by the woman tells how to
 * interpret the day for the rules (it is her own reading of the day).
 */
export function categoriesFromSymbol(symbol: string | null | undefined): { sensation: Sensation; mucus: Mucus } | null {
  if (!symbol) return null;
  if (symbol === 'PEAK') return { sensation: 'SLIPPERY', mucus: 'CLEAR_STRETCHY' };
  if (symbol === 'FERTILE' || symbol === 'FERTILE_SPOTTING') return { sensation: 'WET', mucus: 'CLOUDY_STRETCHY' };
  if (symbol.startsWith('PEAK_DISCHARGE') || symbol.startsWith('DISCHARGE')) return { sensation: 'MOIST', mucus: 'STICKY' };
  // BLEEDING, SPOTTING, DRY, DRY_n, PEAK_DRY_n
  return { sensation: 'DRY', mucus: 'NONE' };
}
