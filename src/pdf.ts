import { PDFDocument, rgb, type PDFImage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { getFont } from './fonts';
import { cropMarks, fitText, frames, grid, labelText, paginate, textArea, PT } from './layout';
import type { Design, Item, Sheet } from './types';

const color = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const mm = (v: number) => v / PT;

export async function makePdf(d: Design, s: Sheet, items: Item[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle('Etiquetas de perfumes');
  const font = await doc.embedFont(getFont(d.font, d.bold).bytes, { subset: false });
  let logo: PDFImage | undefined;
  if (d.logoShow && d.logo) logo = await doc.embedPng(d.logo);
  const g = grid(d, s), area = textArea(d);
  const marks = cropMarks(d, s, g);
  for (const names of paginate(items, g.perPage)) {
    const page = doc.addPage([mm(g.pageW), mm(g.pageH)]);
    const Y = (y: number) => mm(g.pageH - y);
    for (const [x1, y1, x2, y2] of marks)
      page.drawLine({ start: { x: mm(x1), y: Y(y1) }, end: { x: mm(x2), y: Y(y2) }, thickness: 0.4, color: color('#555555') });
    names.forEach((name, i) => {
      const x = g.x0 + (i % g.cols) * (d.width + s.gapX);
      const y = g.y0 + Math.floor(i / g.cols) * (d.height + s.gapY);
      page.drawRectangle({ x: mm(x), y: Y(y + d.height), width: mm(d.width), height: mm(d.height), color: color(d.bgColor) });
      for (const f of frames(d))
        page.drawRectangle({ x: mm(x + f), y: Y(y + d.height - f), width: mm(d.width - 2 * f), height: mm(d.height - 2 * f),
          borderColor: color(d.frameColor), borderWidth: mm(d.frameWidth) });
      if (logo && area.logo) {
        const k = area.logo / Math.max(logo.width, logo.height);
        const w = logo.width * k, h = logo.height * k;
        page.drawImage(logo, { x: mm(x + area.inset + (area.logo - w) / 2), y: Y(y + (d.height + h) / 2), width: mm(w), height: mm(h) });
      }
      const fit = fitText(labelText(name, d), d);
      for (const l of fit.lines)
        page.drawText(l.text, { x: mm(x + l.x), y: Y(y + l.y), size: fit.pt, font, color: color(d.textColor) });
    });
  }
  return doc.save();
}
