import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Agent } from "supertest";
import type { Express } from "express";

export type { Agent };

// Cada archivo de test corre en su propio proceso (aislamiento del runner de Node),
// asi que usa una base de datos temporal unica y no toca los datos de desarrollo.
const DB_FILE = path.join(
  os.tmpdir(),
  `gastos-test-${process.pid}-${crypto.randomUUID()}.db`
);
process.env.NODE_ENV = "test";
process.env.DB_FILE = DB_FILE;
process.env.SESSION_SECRET = "test-secret-key-para-pruebas";

export { DB_FILE };

// Carga la app con un limite de rate configurable (alto por defecto para no
// interferir con pruebas que hacen muchos logins).
// Excepcion a "sin import dinamico": la app lee variables de entorno (DB_FILE,
// AUTH_RATE_LIMIT) al evaluarse; un import estatico las fijaria demasiado tarde.
export async function loadApp(rateLimit = 100000): Promise<Express> {
  process.env.AUTH_RATE_LIMIT = String(rateLimit);
  const mod = await import("../src/app");
  return mod.default;
}

export async function cleanupDb(): Promise<void> {
  // Cierra el handle SQLite para que Windows libere el archivo antes de borrarlo.
  // Import dinamico: reutiliza el singleton ya cargado por loadApp() en este proceso.
  try {
    const { closeDb } = await import("../src/db");
    closeDb();
  } catch {
    /* app no cargada: nada que cerrar */
  }
  for (const suffix of ["", "-wal", "-shm"]) {
    try {
      fs.rmSync(DB_FILE + suffix);
    } catch {
      /* no existe: ignorar */
    }
  }
}

// Obtiene el token CSRF renderizado en un formulario de la pagina indicada.
export async function getCsrf(agent: Agent, url = "/login"): Promise<string> {
  const res = await agent.get(url);
  const m = String(res.text).match(/name="_csrf" value="([a-f0-9]{64})"/);
  if (!m) throw new Error(`No se encontro token CSRF en ${url}`);
  return m[1];
}

// Registra (y deja logueado) un usuario nuevo, devolviendo su email.
export async function registrarUsuario(
  agent: Agent,
  nombre = "Test User"
): Promise<string> {
  const email = `user_${crypto.randomUUID()}@test.com`;
  const token = await getCsrf(agent, "/register");
  const res = await agent
    .post("/register")
    .type("form")
    .send({ _csrf: token, nombre, email, password: "secret1", password2: "secret1" });
  if (res.status !== 302) {
    throw new Error(`Registro fallo con status ${res.status}`);
  }
  return email;
}
