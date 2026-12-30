import { memo } from 'react';
import { getFont } from './fonts';
import { cropMarks, fitText, frames, grid, labelText, textArea, PT } from './layout';
import type { Design, Sheet } from './types';

/** Texto como trazos de la misma fuente que va al PDF. */
function TextLine({ text, x, y, pt, d }: { text: string; x: number; y: number; pt: number; d: Design }) {
  const { font } = getFont(d.font, d.bold);
  const k = (pt * PT) / font.unitsPerEm;
  let pen = 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${k} ${-k})`} fill={d.textColor}>
      {font.layout(text).glyphs.map((g: any, i: number) => {
        const at = pen; pen += g.advanceWidth;
        return <path key={i} transform={`translate(${at} 0)`} d={g.path.toSVG()} />;
      })}
    </g>
  );
}
export function Label({ name, d }: { name: string; d: Design }) {
  const area = textArea(d), fit = fitText(labelText(name, d), d);
  return (
    <g>
      <rect width={d.width} height={d.height} fill={d.bgColor} />
      {frames(d).map(f => <rect key={f} x={f} y={f} width={Math.max(0, d.width - 2 * f)} height={Math.max(0, d.height - 2 * f)}
        fill="none" stroke={d.frameColor} strokeWidth={d.frameWidth} />)}
      {area.logo > 0 && <image href={d.logo} x={area.inset} y={(d.height - area.logo) / 2} width={area.logo} height={area.logo} />}
      {fit.lines.map((l, i) => <TextLine key={i} {...l} pt={fit.pt} d={d} />)}
    </g>
  );
}
export const SheetView = memo(function SheetView({ names, d, s }: { names: string[]; d: Design; s: Sheet }) {
  const g = grid(d, s);
  const unique = [...new Set(names)];
  return (
    <svg className="sheet" viewBox={`0 0 ${g.pageW} ${g.pageH}`}>
      <defs>{unique.map((n, i) => <g id={`lb${i}`} key={n}><Label name={n} d={d} /></g>)}</defs>
      <rect width={g.pageW} height={g.pageH} fill="#fff" />
      {cropMarks(d, s, g).map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#555" strokeWidth={0.15} />)}
      {names.map((n, i) => <use key={i} href={`#lb${unique.indexOf(n)}`}
        x={g.x0 + (i % g.cols) * (d.width + s.gapX)} y={g.y0 + Math.floor(i / g.cols) * (d.height + s.gapY)} />)}
    </svg>
  );
});
