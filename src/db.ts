import { DatabaseSync } from "node:sqlite";
import path from "path";
import fs from "fs";

// SQLite nativo de Node (node:sqlite): sin servidor, sin compilar binarios, portable.
// Ruta configurable por DB_FILE (usada en tests); por defecto <raiz>/data/app.db
const ROOT = path.resolve(__dirname, "..");
const dbFile = process.env.DB_FILE || path.join(ROOT, "data", "app.db");

// Crea el directorio contenedor si es necesario (salvo bases en memoria).
if (dbFile !== ":memory:") {
  const dir = path.dirname(dbFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const db = new DatabaseSync(dbFile);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

// Esquema: se crea si no existe (idempotente).
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre        TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    salario       REAL    NOT NULL DEFAULT 0,
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS gastos (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    descripcion TEXT    NOT NULL,
    monto       REAL    NOT NULL,
    categoria   TEXT    NOT NULL DEFAULT 'Otros',
    fecha       TEXT    NOT NULL DEFAULT (date('now')),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Cierra la conexion (util en tests para liberar el archivo antes de borrarlo).
export function closeDb(): void {
  db.close();
}

export default db;
