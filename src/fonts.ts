import fontkit from '@pdf-lib/fontkit';
import g4 from '../fonts/gelasio-400.ttf?inline';
import g7 from '../fonts/gelasio-700.ttf?inline';
import p4 from '../fonts/playfair-display-400.ttf?inline';
import p7 from '../fonts/playfair-display-700.ttf?inline';
import m4 from '../fonts/montserrat-400.ttf?inline';
import m7 from '../fonts/montserrat-700.ttf?inline';
import c4 from '../fonts/cormorant-garamond-400.ttf?inline';
import c7 from '../fonts/cormorant-garamond-700.ttf?inline';
import type { FontKey } from './types';

export const FONT_NAMES: Record<FontKey, string> = {
  gelasio: 'Gelasio (parecida a Georgia)', playfair: 'Playfair Display (elegante)',
  montserrat: 'Montserrat (moderna)', cormorant: 'Cormorant Garamond (clásica)',
};
const SRC: Record<FontKey, [string, string]> = { gelasio: [g4, g7], playfair: [p4, p7], montserrat: [m4, m7], cormorant: [c4, c7] };
const cache = new Map<string, { bytes: Uint8Array; font: any }>();

export function getFont(key: FontKey, bold: boolean) {
  const id = key + (bold ? '7' : '4');
  let f = cache.get(id);
  if (!f) {
    const bin = atob(SRC[key][bold ? 1 : 0].split(',')[1]);
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    f = { bytes, font: (fontkit as any).create(bytes) };
    cache.set(id, f);
  }
  return f;
}
/** Ancho en unidades de 1 em. Sin kerning, igual que dibuja pdf-lib. */
export function textWidth(font: any, text: string): number {
  return font.layout(text).glyphs.reduce((s: number, g: any) => s + g.advanceWidth, 0) / font.unitsPerEm;
}
