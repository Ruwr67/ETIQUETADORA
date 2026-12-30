import { useDeferredValue, useState } from 'react';
import { grid, fitText, labelText, paginate } from './layout';
import { Label, SheetView } from './Preview';
import { makePdf } from './pdf';
import { FONT_NAMES } from './fonts';
import { cleanState, uid, useStore } from './store';
import type { Design, Item, Sheet, State } from './types';

type Setter = React.Dispatch<React.SetStateAction<State>>;
const same = (a: string, b: string) => a.trim().toLocaleLowerCase('es') === b.trim().toLocaleLowerCase('es');

function download(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
/** Cada renglón: "nombre" o "nombre ; cantidad" (también tabulador, como al copiar de Excel). */
export function parseList(text: string, qty: number): Item[] {
  return text.split(/\r?\n/).flatMap(line => {
    const m = line.trim().match(/^(.*?)(?:\s*[\t;,]\s*(\d+))?$/);
    const name = (m?.[1] ?? '').replace(/[\t;,]+$/, '').trim();
    return name ? [{ id: uid(), name, qty: m?.[2] ? Math.min(2000, Number(m[2])) : qty }] : [];
  });
}
/** Suma cantidades si el perfume ya está en la lista. */
function addItems(items: Item[], added: Item[]): Item[] {
  const out = items.map(i => ({ ...i }));
  for (const a of added) {
    const found = out.find(i => same(i.name, a.name));
    if (found) found.qty = Math.min(2000, found.qty + a.qty); else out.push({ ...a });
  }
  return out;
}
function Num({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="field">{label}
      <input type="number" min={min} max={max} step={step} value={draft ?? value}
        onChange={e => { setDraft(e.target.value); const v = Number(e.target.value); if (e.target.value !== '' && v >= min && v <= max) onChange(v); }}
        onBlur={() => setDraft(null)} />
    </label>
  );
}

function Labels({ state, set }: { state: State; set: Setter }) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState(15);
  const [bulk, setBulk] = useState('');
  const setItems = (f: (i: Item[]) => Item[]) => set(s => ({ ...s, items: f(s.items) }));
  const edit = (id: string, patch: Partial<Item>) => setItems(a => a.map(i => i.id === id ? { ...i, ...patch } : i));
  const per = grid(state.design, state.sheet).perPage;
  const total = state.items.reduce((n, i) => n + (i.name.trim() ? i.qty : 0), 0);
  const free = per && total % per ? per - (total % per) : 0;
  return (<>
    <section>
      <h2>Agregar perfume</h2>
      <form className="row" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; setItems(a => addItems(a, [{ id: uid(), name: name.trim(), qty }])); setName(''); }}>
        <label className="field grow">Nombre (sin “{state.design.prefix}”)
          <input list="catalog" value={name} onChange={e => setName(e.target.value)} placeholder="Yara Candy" />
        </label>
        <Num label="Cantidad" value={qty} onChange={v => setQty(Math.round(v))} min={1} max={2000} />
        <button className="primary">Agregar</button>
      </form>
      <datalist id="catalog">{state.catalog.map(c => <option key={c.id} value={c.name} />)}</datalist>
      <details>
        <summary>Pegar una lista o desde Excel</summary>
        <textarea rows={6} value={bulk} onChange={e => setBulk(e.target.value)} placeholder={'Un perfume por renglón. Cantidad opcional:\nLa Bomba; 14\nLayton; 10\nAzzaro'} />
        <button onClick={() => { setItems(a => addItems(a, parseList(bulk, qty))); setBulk(''); }} disabled={!bulk.trim()}>Agregar lista (sin cantidad: {qty})</button>
      </details>
      {state.catalog.length > 0 && <details>
        <summary>Elegir del catálogo ({state.catalog.length})</summary>
        <div className="chips">{state.catalog.map(c =>
          <button key={c.id} onClick={() => setItems(a => addItems(a, [{ id: uid(), name: c.name, qty }]))}>+ {c.name}</button>)}</div>
      </details>}
    </section>
    <section>
      <h2>En esta impresión</h2>
      <p className="muted">{total} etiquetas · {per} por hoja{free > 0 && ` · quedan ${free} espacios libres en la última hoja`}</p>
      {state.items.length === 0 && <p>Agrega un perfume para ver la hoja.</p>}
      {state.items.map(i => {
        const small = fitText(labelText(i.name, state.design), state.design).small;
        return (<div key={i.id}>
          <div className="row item">
            <input className="grow" aria-label="Nombre" value={i.name} onChange={e => edit(i.id, { name: e.target.value })} />
            <input className="qty" aria-label="Cantidad" type="number" min={0} max={2000} value={i.qty}
              onChange={e => edit(i.id, { qty: Math.min(2000, Math.max(0, Math.round(Number(e.target.value)))) })} />
            <button title="Duplicar" onClick={() => setItems(a => a.flatMap(x => x.id === i.id ? [x, { ...x, id: uid() }] : [x]))}>Duplicar</button>
            <button title="Quitar" aria-label={`Quitar ${i.name}`} onClick={() => setItems(a => a.filter(x => x.id !== i.id))}>✕</button>
          </div>
          {small && <p className="warn">La letra queda muy pequeña. Acorta el nombre o agranda la etiqueta.</p>}
        </div>);
      })}
      {state.items.length > 0 && <div className="row">
        <button onClick={() => set(s => ({ ...s, catalog: [...s.catalog, ...s.items.filter(i => i.name.trim() && !s.catalog.some(c => same(c.name, i.name))).map(i => ({ id: uid(), name: i.name.trim() }))] }))}>Guardar nombres en el catálogo</button>
        <button onClick={() => confirm('¿Vaciar la lista de impresión?') && setItems(() => [])}>Vaciar lista</button>
      </div>}
    </section>
  </>);
}

function Catalog({ state, set }: { state: State; set: Setter }) {
  const [name, setName] = useState('');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const shown = state.catalog.filter(c => c.name.toLocaleLowerCase('es').includes(q.toLocaleLowerCase('es')));
  return (<>
    <section>
      <h2>Catálogo</h2>
      <form className="row" onSubmit={e => { e.preventDefault(); const n = name.trim(); if (n && !state.catalog.some(c => same(c.name, n))) set(s => ({ ...s, catalog: [...s.catalog, { id: uid(), name: n }] })); setName(''); }}>
        <input className="grow" aria-label="Nuevo perfume" placeholder="Nuevo perfume" value={name} onChange={e => setName(e.target.value)} />
        <button className="primary">Guardar</button>
      </form>
      <input aria-label="Buscar" placeholder="Buscar" value={q} onChange={e => setQ(e.target.value)} />
      {shown.map(c => <div className="row item" key={c.id}>
        <input className="grow" aria-label="Nombre" value={c.name} onChange={e => set(s => ({ ...s, catalog: s.catalog.map(x => x.id === c.id ? { ...x, name: e.target.value } : x) }))} />
        <button onClick={() => set(s => ({ ...s, items: addItems(s.items, [{ id: uid(), name: c.name, qty: 15 }]) }))}>Imprimir 15</button>
        <button aria-label={`Borrar ${c.name}`} onClick={() => confirm(`¿Borrar “${c.name}” del catálogo?`) && set(s => ({ ...s, catalog: s.catalog.filter(x => x.id !== c.id) }))}>✕</button>
      </div>)}
    </section>
    <section>
      <h2>Copia de respaldo</h2>
      <p className="muted">Guarda el catálogo, la lista y los diseños en un archivo.</p>
      <div className="row">
        <button onClick={() => download(JSON.stringify(state), 'respaldo-etiquetas.json', 'application/json')}>Exportar respaldo</button>
        <label className="button">Restaurar respaldo
          <input type="file" accept=".json" hidden onChange={async e => {
            const file = e.target.files?.[0]; e.target.value = '';
            if (!file) return;
            try {
              const data = JSON.parse(await file.text());
              if (!data?.design || !Array.isArray(data.catalog)) throw new Error();
              if (confirm('Esto reemplaza el catálogo, la lista y los diseños actuales. ¿Continuar?')) { set(cleanState(data)); setMsg('Respaldo restaurado.'); }
            } catch { setMsg('Ese archivo no es un respaldo de esta aplicación.'); }
          }} />
        </label>
      </div>
      <p role="status">{msg}</p>
    </section>
  </>);
}

/** Reduce el logo y lo convierte a PNG. */
async function readLogo(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 500 / Math.max(img.width, img.height));
  const side = Math.round(Math.max(img.width, img.height) * k);
  const c = document.createElement('canvas'); c.width = c.height = side;
  c.getContext('2d')!.drawImage(img, (side - img.width * k) / 2, (side - img.height * k) / 2, img.width * k, img.height * k);
  return c.toDataURL('image/png');
}

function Editor({ state, set }: { state: State; set: Setter }) {
  const d = state.design, s = state.sheet;
  const [preset, setPreset] = useState('');
  const [err, setErr] = useState('');
  const up = (p: Partial<Design>) => set(x => ({ ...x, design: { ...x.design, ...p } }));
  const sh = (p: Partial<Sheet>) => set(x => ({ ...x, sheet: { ...x.sheet, ...p } }));
  const color = (label: string, key: 'textColor' | 'bgColor' | 'frameColor') =>
    <label className="field">{label}<input type="color" value={d[key]} onChange={e => up({ [key]: e.target.value })} /></label>;
  const check = (label: string, value: boolean, on: (v: boolean) => void) =>
    <label className="check"><input type="checkbox" checked={value} onChange={e => on(e.target.checked)} />{label}</label>;
  return (<>
    <section>
      <h2>Formatos guardados</h2>
      {state.presets.map(p => <div className="row item" key={p.name}>
        <button className="grow" onClick={() => up(p.design)}>Usar “{p.name}”</button>
        <button aria-label={`Borrar formato ${p.name}`} onClick={() => confirm(`¿Borrar el formato “${p.name}”?`) && set(x => ({ ...x, presets: x.presets.filter(y => y.name !== p.name) }))}>✕</button>
      </div>)}
      <form className="row" onSubmit={e => { e.preventDefault(); const n = preset.trim(); if (!n) return;
        if (state.presets.some(p => p.name === n) && !confirm(`¿Reemplazar “${n}”?`)) return;
        set(x => ({ ...x, presets: [...x.presets.filter(p => p.name !== n), { name: n, design: x.design }] })); setPreset(''); }}>
        <input className="grow" aria-label="Nombre del formato" placeholder="Nombre para el formato actual" value={preset} onChange={e => setPreset(e.target.value)} />
        <button>Guardar</button>
      </form>
    </section>
    <section>
      <h2>Texto</h2>
      <label className="field">Prefijo<input value={d.prefix} onChange={e => up({ prefix: e.target.value })} /></label>
      <label className="field">Fuente<select value={d.font} onChange={e => up({ font: e.target.value as Design['font'] })}>
        {Object.entries(FONT_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <div className="row">
        <Num label="Tamaño máximo (pt)" value={d.maxPt} onChange={v => up({ maxPt: v })} min={4} max={40} step={0.5} />
        {color('Color del texto', 'textColor')}{color('Color del fondo', 'bgColor')}
      </div>
      <div className="row">{check('Negrita', d.bold, v => up({ bold: v }))}{check('Mayúsculas', d.uppercase, v => up({ uppercase: v }))}</div>
    </section>
    <section>
      <h2>Marco</h2>
      <label className="field">Estilo<select value={d.frame} onChange={e => up({ frame: e.target.value as Design['frame'] })}>
        <option value="none">Sin marco</option><option value="simple">Una línea</option><option value="double">Línea doble</option></select></label>
      {d.frame !== 'none' && <div className="row">
        {color('Color', 'frameColor')}
        <Num label="Grosor (mm)" value={d.frameWidth} onChange={v => up({ frameWidth: v })} min={0.05} max={1.5} step={0.05} />
        <Num label="Distancia al borde (mm)" value={d.frameInset} onChange={v => up({ frameInset: v })} min={0} max={4} step={0.05} />
      </div>}
    </section>
    <section>
      <h2>Logo</h2>
      <label className="button">{d.logo ? 'Cambiar imagen' : 'Elegir imagen'}
        <input type="file" accept="image/*" hidden onChange={async e => {
          const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
          try { up({ logo: await readLogo(f), logoShow: true }); setErr(''); } catch { setErr('No se pudo leer esa imagen. Prueba con PNG o JPG.'); }
        }} />
      </label>
      {err && <p className="warn">{err}</p>}
      {d.logo && <div className="row">{check('Mostrar logo', d.logoShow, v => up({ logoShow: v }))}
        <Num label="Tamaño (mm)" value={d.logoSize} onChange={v => up({ logoSize: v })} min={2} max={60} step={0.5} /></div>}
    </section>
    <section>
      <h2>Medidas y hoja</h2>
      <div className="row">
        <Num label="Ancho etiqueta (mm)" value={d.width} onChange={v => up({ width: v })} min={10} max={190} step={0.5} />
        <Num label="Alto etiqueta (mm)" value={d.height} onChange={v => up({ height: v })} min={5} max={250} step={0.5} />
      </div>
      <label className="field">Papel<select value={s.paper} onChange={e => sh({ paper: e.target.value as Sheet['paper'] })}>
        <option value="A4">A4 (210 × 297 mm)</option><option value="carta">Carta (216 × 279 mm)</option><option value="oficio">Oficio (216 × 330 mm)</option></select></label>
      <div className="row">
        <Num label="Margen mínimo (mm)" value={s.margin} onChange={v => sh({ margin: v })} min={0} max={40} />
        <Num label="Entre columnas (mm)" value={s.gapX} onChange={v => sh({ gapX: v })} min={0} max={20} step={0.5} />
        <Num label="Entre filas (mm)" value={s.gapY} onChange={v => sh({ gapY: v })} min={0} max={20} step={0.5} />
      </div>
      {check('Marcas de corte', s.cropMarks, v => sh({ cropMarks: v }))}
    </section>
  </>);
}

export default function App() {
  const { state, setState, saveError } = useStore();
  const [tab, setTab] = useState<'etiquetas' | 'catalogo' | 'diseno'>('etiquetas');
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const view = useDeferredValue(state);
  const g = grid(view.design, view.sheet);
  const pages = paginate(view.items, g.perPage);
  const current = Math.min(page, Math.max(0, pages.length - 1));
  async function pdf() {
    setBusy(true); setError('');
    try { download(await makePdf(state.design, state.sheet, state.items) as BlobPart, 'etiquetas.pdf', 'application/pdf'); }
    catch (e) { console.error(e); setError('No se pudo crear el PDF.'); }
    setBusy(false);
  }
  return (
    <div className="app">
      <aside>
        <header><h1>Etiquetas</h1><span>Fragancias Torre Fuerte</span></header>
        <nav>{([['etiquetas', 'Etiquetas'], ['catalogo', 'Catálogo'], ['diseno', 'Diseño']] as const).map(([k, v]) =>
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{v}</button>)}</nav>
        {saveError && <p className="warn">El navegador no pudo guardar los cambios. Exporta un respaldo desde Catálogo.</p>}
        {tab === 'etiquetas' ? <Labels state={state} set={setState} /> : tab === 'catalogo' ? <Catalog state={state} set={setState} /> : <Editor state={state} set={setState} />}
      </aside>
      <main>
        <div className="toolbar">
          <div className="row">
            <button onClick={() => setPage(current - 1)} disabled={current === 0}>‹</button>
            <span>Hoja {pages.length ? current + 1 : 0} de {pages.length} · {g.cols} × {g.rows}</span>
            <button onClick={() => setPage(current + 1)} disabled={current >= pages.length - 1}>›</button>
          </div>
          <button className="primary" onClick={pdf} disabled={busy || !pages.length}>{busy ? 'Creando…' : 'Descargar PDF'}</button>
        </div>
        <p className="muted">Al imprimir, elige <b>Tamaño real</b> o escala <b>100 %</b>.</p>
        {error && <p className="warn">{error}</p>}
        {!g.perPage && <p className="warn">La etiqueta no entra en la hoja. Reduce la medida o el margen.</p>}
        <div className="zoom">
          <svg viewBox={`0 0 ${view.design.width} ${view.design.height}`} aria-label="Muestra ampliada">
            <Label name={view.items.find(i => i.name.trim())?.name ?? 'Yara Candy'} d={view.design} />
          </svg>
        </div>
        <SheetView names={pages[current] ?? []} d={view.design} s={view.sheet} />
      </main>
    </div>
  );
}
