import { before, after, describe, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import type { Express } from "express";
import { loadApp, cleanupDb, getCsrf } from "./setup";

let app: Express;

before(async () => {
  // Limite bajo para poder disparar el 429 en pocas peticiones.
  app = await loadApp(3);
});
after(cleanupDb);

describe("Rate limiting en autenticacion", () => {
  test("bloquea con 429 tras superar el limite de intentos", async () => {
    const agent = request.agent(app);
    const token = await getCsrf(agent, "/login");

    const codes: number[] = [];
    for (let i = 0; i < 5; i++) {
      const res = await agent
        .post("/login")
        .type("form")
        .send({ _csrf: token, email: "brute@test.com", password: "malamal" });
      codes.push(res.status);
    }

    // Con limite 3: las primeras pasan (401) y luego aparece 429.
    assert.ok(codes.includes(429), `esperaba un 429 en ${JSON.stringify(codes)}`);
    assert.equal(codes[codes.length - 1], 429, "el ultimo intento debe estar bloqueado");
  });
});
