import { useEffect, useState } from 'react';
import { BASE, DEFAULT, PAPERS, type Design, type State } from './types';
import { FONT_NAMES } from './fonts';

const KEY = 'etiquetas-torre-fuerte-v1';
export const uid = () => Math.random().toString(36).slice(2, 10);

const num = (v: unknown, def: number, min: number, max: number) =>
  typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
const hex = (v: unknown, def: string) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : def;

export function cleanDesign(v: any): Design {
  const d = { ...BASE, ...(v ?? {}) };
  return {
    prefix: String(d.prefix), font: Object.hasOwn(FONT_NAMES, d.font) ? d.font : BASE.font,
    bold: !!d.bold, uppercase: !!d.uppercase, maxPt: num(d.maxPt, BASE.maxPt, 4, 40),
    textColor: hex(d.textColor, BASE.textColor), bgColor: hex(d.bgColor, BASE.bgColor),
    frame: ['none', 'simple', 'double'].includes(d.frame) ? d.frame : BASE.frame,
    frameColor: hex(d.frameColor, BASE.frameColor), frameWidth: num(d.frameWidth, 0.2, 0.05, 1.5),
    frameInset: num(d.frameInset, 0.65, 0, 4), width: num(d.width, 30, 10, 190), height: num(d.height, 10, 5, 250),
    logo: typeof d.logo === 'string' && d.logo.startsWith('data:image/png;base64,') ? d.logo : '',
    logoShow: !!d.logoShow, logoSize: num(d.logoSize, 6, 2, 60),
  };
}
/** Valida datos guardados o de una copia de respaldo. */
export function cleanState(v: any): State {
  const s = v?.sheet ?? {};
  const list = (a: unknown): any[] => Array.isArray(a) ? a.filter(x => x && typeof x.name === 'string') : [];
  return {
    design: cleanDesign(v?.design),
    sheet: {
      paper: Object.hasOwn(PAPERS, s.paper) ? s.paper : 'A4', margin: num(s.margin, 10, 0, 40),
      gapX: num(s.gapX, 2, 0, 20), gapY: num(s.gapY, 1, 0, 20), cropMarks: s.cropMarks ?? true,
    },
    items: list(v?.items).map(i => ({ id: uid(), name: i.name, qty: Math.round(num(i.qty, 1, 0, 2000)) })),
    catalog: list(v?.catalog).map(c => ({ id: uid(), name: c.name })),
    presets: Array.isArray(v?.presets) ? list(v.presets).map(p => ({ name: p.name, design: cleanDesign(p.design) })) : DEFAULT.presets,
  };
}
export function useStore() {
  const [state, setState] = useState<State>(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) return cleanState(JSON.parse(raw)); } catch { /* datos dañados */ }
    return DEFAULT;
  });
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); setSaveError(false); } catch { setSaveError(true); }
  }, [state]);
  return { state, setState, saveError };
}
