import { getFont, textWidth } from './fonts';
import { PAPERS, type Design, type Item, type Sheet } from './types';

export const PT = 25.4 / 72; // mm por punto
export const LINE = 1.02;

export function labelText(name: string, d: Design): string {
  const t = [d.prefix, name].map(s => s.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
  return d.uppercase ? t.toLocaleUpperCase('es') : t;
}
/** Quita caracteres que la fuente no tiene (emojis, etc.). */
function printable(font: any, s: string) {
  return Array.from(s).filter(c => font.hasGlyphForCodePoint(c.codePointAt(0)!)).join('');
}
export function textArea(d: Design) {
  const inset = d.frame === 'none' ? 0.5 : d.frameInset + d.frameWidth + 0.45 + (d.frame === 'double' ? 0.5 : 0);
  const logo = d.logoShow && d.logo ? Math.min(d.logoSize, d.height - 2 * inset, d.width / 2) : 0;
  const left = inset + (logo ? logo + 0.6 : 0);
  return { inset, logo, x: left, w: Math.max(1, d.width - left - inset), h: Math.max(1, d.height - 2 * inset) };
}
function partitions(words: string[], n: number): string[][] {
  if (n === 1) return [[words.join(' ')]];
  const out: string[][] = [];
  for (let i = 1; i <= words.length - n + 1; i++)
    for (const rest of partitions(words.slice(i), n - 1)) out.push([words.slice(0, i).join(' '), ...rest]);
  return out;
}
export interface Fitted { lines: { text: string; x: number; y: number }[]; pt: number; small: boolean }

/** Busca la letra más grande (hasta el máximo) con la que el texto entra en 1 a 3 líneas. */
export function fitText(raw: string, d: Design): Fitted {
  const { font } = getFont(d.font, d.bold);
  const area = textArea(d);
  const words = printable(font, raw).split(' ').filter(Boolean).slice(0, 14);
  if (!words.length) return { lines: [], pt: d.maxPt, small: false };
  const cap = (font.capHeight || font.ascent * 0.72) / font.unitsPerEm;
  const options = [1, 2, 3].filter(n => n <= words.length).map(n => {
    let best: { lines: string[]; w: number } | null = null;
    for (const lines of partitions(words, n)) {
      const w = Math.max(...lines.map(l => textWidth(font, l)));
      if (!best || w < best.w) best = { lines, w };
    }
    // tamaño en mm que cabe a lo ancho y a lo alto
    const size = Math.min(d.maxPt * PT, area.w / best!.w, area.h / ((n - 1) * LINE + cap + 0.06));
    return { lines: best!.lines, size };
  });
  let pick = options[0];
  for (const o of options) if (o.size > pick.size + 0.02) pick = o;
  const { size, lines } = pick;
  const block = (lines.length - 1) * LINE * size + cap * size;
  const top = (d.height - block) / 2 + cap * size;
  return {
    pt: size / PT, small: size / PT < 5,
    lines: lines.map((text, i) => ({ text, x: area.x + (area.w - textWidth(font, text) * size) / 2, y: top + i * LINE * size })),
  };
}
export interface Grid {
  pageW: number; pageH: number; cols: number; rows: number; perPage: number; x0: number; y0: number;
}
export function grid(d: Design, s: Sheet): Grid {
  const [pageW, pageH] = PAPERS[s.paper];
  const count = (page: number, size: number, gap: number) =>
    Math.max(0, Math.floor((page - 2 * s.margin + gap) / (size + gap) + 1e-6));
  const cols = count(pageW, d.width, s.gapX), rows = count(pageH, d.height, s.gapY);
  return {
    pageW, pageH, cols, rows, perPage: cols * rows,
    x0: (pageW - cols * d.width - (cols - 1) * s.gapX) / 2,
    y0: (pageH - rows * d.height - (rows - 1) * s.gapY) / 2,
  };
}
export function paginate(items: Item[], perPage: number): string[][] {
  const all = items.flatMap(i => i.name.trim() ? Array<string>(Math.max(0, i.qty)).fill(i.name) : []);
  const pages: string[][] = [];
  if (perPage > 0) for (let i = 0; i < all.length; i += perPage) pages.push(all.slice(i, i + perPage));
  return pages;
}
/** Líneas de corte en los márgenes, fuera de las etiquetas: [x1, y1, x2, y2] en mm. */
export function cropMarks(d: Design, s: Sheet, g: Grid): number[][] {
  if (!s.cropMarks || !g.perPage) return [];
  const len = Math.min(4, g.x0 - 1, g.y0 - 1);
  if (len <= 0.5) return [];
  const w = g.cols * d.width + (g.cols - 1) * s.gapX, h = g.rows * d.height + (g.rows - 1) * s.gapY;
  const out: number[][] = [];
  for (let c = 0; c < g.cols; c++) for (const x of [g.x0 + c * (d.width + s.gapX), g.x0 + c * (d.width + s.gapX) + d.width])
    out.push([x, g.y0 - 0.8 - len, x, g.y0 - 0.8], [x, g.y0 + h + 0.8, x, g.y0 + h + 0.8 + len]);
  for (let r = 0; r < g.rows; r++) for (const y of [g.y0 + r * (d.height + s.gapY), g.y0 + r * (d.height + s.gapY) + d.height])
    out.push([g.x0 - 0.8 - len, y, g.x0 - 0.8, y], [g.x0 + w + 0.8, y, g.x0 + w + 0.8 + len, y]);
  return out;
}
export function frames(d: Design): number[] {
  return d.frame === 'none' ? [] : d.frame === 'simple' ? [d.frameInset] : [d.frameInset, d.frameInset + d.frameWidth + 0.4];
}
