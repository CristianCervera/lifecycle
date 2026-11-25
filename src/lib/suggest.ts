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

const MUCUS: [Mucus, RegExp[]][] = [
  [
    'CLEAR_STRETCHY',
    [/\btranspar/, /\bcristal/, /\bclara de huevo/, /\bclaro\b/, /\bclara\b/, /\bse estira mucho/, /\bmuy elastic/, /\begg white/, /\bclear/, /\btransparent/, /\bvery stretch/, /\bglassy/],
  ],
  ['CLOUDY_STRETCHY', [/\bturbi/, /\bopac/, /\bestir/, /\belastic/, /\bhilo/, /\bfilament/, /\bcloud/, /\bstretch/, /\bstring/, /\bopaque/]],
  ['CREAMY', [/\bcrem/, /\blocion/, /\bleche/, /\blechos/, /\bblanc/, /\bblanqu/, /\bcream/, /\blotion/, /\bmilk/, /\bwhite/]],
  ['STICKY', [/\bpegajos/, /\bespes/, /\bpastos/, /\bgrumo/, /\bgomos/, /\bse rompe/, /\bamarill/, /\bsticky/, /\btacky/, /\bthick/, /\bpasty/, /\bcrumbl/, /\bgummy/, /\bbreaks/]],
  ['NONE', [/\bnada\b/, /\bno (veo|hay|he visto)/, /\bsin moco/, /\bnothing/, /\bnone\b/, /\bno mucus/, /\bdidn t see/]],
];

/** Negation right before the word, allowing one word in between («no está mojada», «not wet»). */
const NEGATION = /\b(no|ni|sin|nada de|not|no longer|without|isn t|wasn t|never)\s+(?:\S+\s+)?$/;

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
export const suggestMucus = (text: string) => firstMatch(text, MUCUS);
