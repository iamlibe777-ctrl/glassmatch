PRAGMA foreign_keys = ON;

-- Grupos de CARCASA: mismo alto x ancho exacto del cuerpo (dato del repo upstream).
CREATE TABLE IF NOT EXISTS case_groups (
  id INTEGER PRIMARY KEY,
  height_mm REAL NOT NULL,
  width_mm REAL NOT NULL,
  UNIQUE (height_mm, width_mm)
);

CREATE TABLE IF NOT EXISTS devices (
  id INTEGER PRIMARY KEY,
  brand TEXT NOT NULL,
  name TEXT NOT NULL,              -- nombre comercial
  model_code TEXT,                 -- p. ej. SM-A155F (vacío hasta tener fuente)
  screen_diag_in REAL,             -- vacío: el upstream no lo trae
  screen_w_mm REAL, screen_h_mm REAL,
  front_camera TEXT,
  notch_type TEXT,                 -- gota, perforación, isla, ninguno...
  height_mm REAL, width_mm REAL,   -- cuerpo
  case_group_id INTEGER REFERENCES case_groups(id),
  source TEXT NOT NULL,
  UNIQUE (brand, name, height_mm, width_mm)
);
CREATE INDEX IF NOT EXISTS idx_devices_case_group ON devices(case_group_id);

-- Grupos de MICA (protector de pantalla). Independientes de los de carcasa.
CREATE TABLE IF NOT EXISTS glass_groups (
  id INTEGER PRIMARY KEY,
  label TEXT,
  verification TEXT NOT NULL DEFAULT 'unknown'
    CHECK (verification IN ('confirmed','probable','unknown')),
  source TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS glass_group_members (
  group_id INTEGER NOT NULL REFERENCES glass_groups(id) ON DELETE CASCADE,
  device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, device_id)
);

-- Pruebas físicas / documentación que respaldan una equivalencia de mica.
CREATE TABLE IF NOT EXISTS verification_log (
  id INTEGER PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES glass_groups(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('physical_test','supplier_doc','other')),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Reportes de equivalencias incorrectas.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  device_a INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  device_b INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
