export interface Row { id: number; brand: string; name: string; model_code: string | null }
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

export function buildIndex(rows: Row[]) {
  const items = rows.map((r) => {
    const text = norm(`${r.brand} ${r.name} ${r.model_code ?? ""}`);
    return { r, tokens: text.split(" "), compact: text.replace(/ /g, "") };
  });
  return (query: string, limit = 8): Row[] => {
    const qt = norm(query).split(" ").filter(Boolean);
    if (!qt.length) return [];
    const scored: { r: Row; s: number }[] = [];
    for (const it of items) {
      let total = 0;
      for (const q of qt) {
        let best = 0;
        for (const t of it.tokens) {
          if (t === q) best = Math.max(best, 4);
          else if (t.startsWith(q)) best = Math.max(best, 3);
          else if (q.length >= 4 && lev(q, t.slice(0, q.length), q.length >= 7 ? 2 : 1) <= (q.length >= 7 ? 2 : 1)) best = Math.max(best, 1);
        }
        if (!best && it.compact.includes(q)) best = 2; // "a15" dentro de "galaxya15"
        if (!best) { total = 0; break; }
        total += best;
      }
      if (total) scored.push({ r: it.r, s: total - it.tokens.length * 0.01 });
    }
    return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.r);
  };
}
