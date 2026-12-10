// Importa data/upstream/charts (al5hafii/mobiles-compatibility-charts, MIT) a SQLite.
// Solo carga marca, nombre y medidas de cuerpo. NO crea grupos de mica ni confirma nada.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DIR = "data/upstream/charts";
const db = new Database("data/glassmatch.db");
db.exec(fs.readFileSync("db/schema.sql", "utf8"));

const LINE = /^(.*?)\s{2,}([\d.]+)\s*X\s*([\d.]+)\s*$/;
const unparsed: string[] = [];
const insGroup = db.prepare("INSERT OR IGNORE INTO case_groups(height_mm,width_mm) VALUES (?,?)");
const getGroup = db.prepare("SELECT id FROM case_groups WHERE height_mm=? AND width_mm=?");
const insDev = db.prepare(
  "INSERT OR IGNORE INTO devices(brand,name,height_mm,width_mm,case_group_id,source) VALUES (?,?,?,?,?,?)"
);
let n = 0;
db.transaction(() => {
  for (const f of fs.readdirSync(DIR)) {
    for (const raw of fs.readFileSync(path.join(DIR, f), "utf8").split(/\r?\n/)) {
      if (!raw.trim()) continue;
      const m = LINE.exec(raw);
      if (!m) { unparsed.push(`${f}: ${raw}`); continue; }
      const full = m[1].trim(), h = +m[2], w = +m[3];
      const [brand, ...rest] = full.split(/\s+/); // limitación: marcas de 2 palabras
      insGroup.run(h, w);
      const gid = (getGroup.get(h, w) as { id: number }).id;
      n += insDev.run(brand, rest.join(" ") || brand, h, w, gid, "al5hafii/mobiles-compatibility-charts (MIT)").changes;
    }
  }
})();
fs.writeFileSync("data/unparsed.txt", unparsed.join("\n"));
console.log(`dispositivos: ${n} | líneas sin leer: ${unparsed.length} (ver data/unparsed.txt)`);
