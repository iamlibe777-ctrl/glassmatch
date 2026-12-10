import express from "express";
import Database from "better-sqlite3";
import { buildIndex, type Row } from "./search.js"; // Asegúrate de que este archivo exista
import path from "path";

// Usamos process.cwd() para que Vercel encuentre la carpeta desde la raíz del proyecto
const dbPath = path.resolve(process.cwd(), "data/glassmatch.db");
const db = new Database(dbPath, { readonly: false });
db.pragma("foreign_keys = ON");

const search = buildIndex(db.prepare("SELECT id,brand,name,model_code FROM devices").all() as Row[]);
const app = express();

app.get("/api/search", (req, res) => res.json(search(String(req.query.q ?? ""))));

app.get("/api/device/:id", (req, res) => {
  const id = Number(req.params.id);
  const device = db.prepare("SELECT * FROM devices WHERE id=?").get(id) as any;
  if (!device) return res.status(404).json({ error: "no existe" });
  
  const fromGroups = db.prepare(`
    SELECT d.id,d.brand,d.name,d.model_code,g.id AS group_id,g.verification,g.source
    FROM glass_group_members me
    JOIN glass_groups g ON g.id=me.group_id
    JOIN glass_group_members o ON o.group_id=g.id AND o.device_id<>me.device_id
    JOIN devices d ON d.id=o.device_id
    WHERE me.device_id=?`).all(id) as any[];
    
  const known = new Set(fromGroups.map((x) => x.id));
  
  const sameBody = db.prepare(
    "SELECT id,brand,name,model_code FROM devices WHERE case_group_id=? AND id<>? ORDER BY brand,name"
  ).all(device.case_group_id, id) as any[];
  
  const level = (v: string) => fromGroups.filter((x) => x.verification === v);
  
  const probable = [
    ...level("probable"),
    ...sameBody.filter((x) => !known.has(x.id)).map((x) => ({
      ...x, verification: "probable", source: "mismo tamaño de cuerpo (upstream), sin verificar",
    })),
  ];
  
  res.json({ device, confirmed: level("confirmed"), probable, unknown: level("unknown"),
    hasData: !!(fromGroups.length || sameBody.length) });
});

// ESTO ES CLAVE PARA VERCEL:
export default app;