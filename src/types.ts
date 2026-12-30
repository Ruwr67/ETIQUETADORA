export type FontKey = 'gelasio' | 'playfair' | 'montserrat' | 'cormorant';
export interface Design {
  prefix: string; font: FontKey; bold: boolean; uppercase: boolean;
  maxPt: number; textColor: string; bgColor: string;
  frame: 'none' | 'simple' | 'double'; frameColor: string; frameWidth: number; frameInset: number;
  width: number; height: number;
  logo: string; logoShow: boolean; logoSize: number;
}
export interface Sheet {
  paper: 'A4' | 'carta' | 'oficio'; margin: number; gapX: number; gapY: number; cropMarks: boolean;
}
export interface Item { id: string; name: string; qty: number }
export interface Preset { name: string; design: Design }
export interface State {
  design: Design; sheet: Sheet; items: Item[]; catalog: { id: string; name: string }[]; presets: Preset[];
}
export const PAPERS = { A4: [210, 297], carta: [215.9, 279.4], oficio: [215.9, 330] } as const;

export const BASE: Design = {
  prefix: 'INSP.', font: 'gelasio', bold: true, uppercase: true, maxPt: 9.5,
  textColor: '#ffffff', bgColor: '#080808', frame: 'simple', frameColor: '#d4af37', frameWidth: 0.2, frameInset: 0.65,
  width: 30, height: 10, logo: '', logoShow: false, logoSize: 6,
};
export const DEFAULT: State = {
  design: BASE,
  sheet: { paper: 'A4', margin: 10, gapX: 2, gapY: 1, cropMarks: true },
  items: [], catalog: [],
  presets: [
    { name: 'Negro y dorado', design: BASE },
    { name: 'Ahorro de tinta', design: { ...BASE, bgColor: '#ffffff', textColor: '#111111', frameColor: '#8a6d1d' } },
  ],
};
