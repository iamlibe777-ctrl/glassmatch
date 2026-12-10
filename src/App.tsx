import { useEffect, useRef, useState } from "react";

type Dev = { id: number; brand: string; name: string; model_code: string | null; source?: string };
type Result = { device: Dev & { height_mm: number; width_mm: number }; confirmed: Dev[]; probable: Dev[]; unknown: Dev[]; hasData: boolean };
const label = (d: Dev) => `${d.brand} ${d.name}`;

function Section({ title, hint, cls, items }: { title: string; hint: string; cls: string; items: Dev[] }) {
  if (!items.length) return null;
  return (
    <section className={`sec ${cls}`}>
      <h2>{title} <small>({items.length})</small></h2>
      <p className="hint">{hint}</p>
      <ul>{items.map((d) => <li key={d.id}><b>{label(d)}</b>{d.model_code && <span className="code">{d.model_code}</span>}</li>)}</ul>
    </section>
  );
}

export default function App() {
  const [q, setQ] = useState("");
  const [sugg, setSugg] = useState<Dev[]>([]);
  const [res, setRes] = useState<Result | null>(null);
  const timer = useRef<number>();

  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!q.trim()) { setSugg([]); return; }
    timer.current = window.setTimeout(async () => setSugg(await (await fetch(`/api/search?q=${encodeURIComponent(q)}`)).json()), 120);
  }, [q]);

  async function pick(d: Dev) {
    setQ(label(d)); setSugg([]);
    setRes(await (await fetch(`/api/device/${d.id}`)).json());
  }

  return (
    <main>
      <h1>GlassMatch</h1>
      <input autoFocus value={q} placeholder="Marca, modelo o código (ej. Samsung A15)"
        onChange={(e) => { setQ(e.target.value); setRes(null); }} />
      {sugg.length > 0 && <ul className="sugg">{sugg.map((d) => <li key={d.id} onClick={() => pick(d)}>{label(d)}</li>)}</ul>}
      {res && (
        <div className="results">
          <h2 className="searched">{label(res.device)} <small>{res.device.height_mm} × {res.device.width_mm} mm</small></h2>
          <Section cls="ok" title="Compatibilidad confirmada" hint="Documentada o probada físicamente." items={res.confirmed} />
          <Section cls="maybe" title="Compatibilidad probable" hint="Coincidencia física (mismo tamaño de cuerpo). NO verificada: probar la mica antes de vender." items={res.probable} />
          <Section cls="unk" title="Compatibilidad desconocida" hint="Sin datos suficientes." items={res.unknown} />
          {!res.hasData && <p className="empty">Sin datos suficientes: no hay otros modelos con la misma medida registrados.</p>}
        </div>
      )}
    </main>
  );
}
