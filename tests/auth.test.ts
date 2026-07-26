import { before, after, describe, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import request from "supertest";
import type { Express } from "express";
import { loadApp, cleanupDb, getCsrf } from "./setup";

let app: Express;

before(async () => {
  app = await loadApp();
});
after(cleanupDb);

describe("Autenticacion y sesiones", () => {
  test("ruta protegida sin sesion redirige a /login", async () => {
    const res = await request(app).get("/dashboard");
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/login");
  });

  test("registro valido crea sesion y redirige a /dashboard", async () => {
    const agent = request.agent(app);
    const token = await getCsrf(agent, "/register");
    const email = `nuevo_${crypto.randomUUID()}@test.com`;
    const res = await agent
      .post("/register")
      .type("form")
      .send({ _csrf: token, nombre: "Ana", email, password: "secret1", password2: "secret1" });
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/dashboard");

    const dash = await agent.get("/dashboard");
    assert.equal(dash.status, 200);
    assert.match(dash.text, /Ana/);
  });

  test("registro con contrasenas distintas devuelve 400", async () => {
    const agent = request.agent(app);
    const token = await getCsrf(agent, "/register");
    const res = await agent
      .post("/register")
      .type("form")
      .send({
        _csrf: token,
        nombre: "Bob",
        email: `bob_${crypto.randomUUID()}@test.com`,
        password: "secret1",
        password2: "otra123",
      });
    assert.equal(res.status, 400);
  });

  test("registro con contrasena corta devuelve 400", async () => {
    const agent = request.agent(app);
    const token = await getCsrf(agent, "/register");
    const res = await agent
      .post("/register")
      .type("form")
      .send({
        _csrf: token,
        nombre: "Bob",
        email: `bob_${crypto.randomUUID()}@test.com`,
        password: "123",
        password2: "123",
      });
    assert.equal(res.status, 400);
  });

  test("registro con email duplicado devuelve 400", async () => {
    const email = `dup_${crypto.randomUUID()}@test.com`;
    const a1 = request.agent(app);
    const t1 = await getCsrf(a1, "/register");
    const r1 = await a1
      .post("/register")
      .type("form")
      .send({ _csrf: t1, nombre: "Uno", email, password: "secret1", password2: "secret1" });
    assert.equal(r1.status, 302);

    const a2 = request.agent(app);
    const t2 = await getCsrf(a2, "/register");
    const r2 = await a2
      .post("/register")
      .type("form")
      .send({ _csrf: t2, nombre: "Dos", email, password: "secret1", password2: "secret1" });
    assert.equal(r2.status, 400);
  });

  test("login con credenciales invalidas devuelve 401", async () => {
    const agent = request.agent(app);
    const token = await getCsrf(agent, "/login");
    const res = await agent
      .post("/login")
      .type("form")
      .send({ _csrf: token, email: "noexiste@test.com", password: "malamal" });
    assert.equal(res.status, 401);
  });

  test("login correcto tras registro redirige a /dashboard", async () => {
    // Registrar, cerrar sesion, y volver a entrar.
    const email = `login_${crypto.randomUUID()}@test.com`;
    const reg = request.agent(app);
    const tr = await getCsrf(reg, "/register");
    await reg
      .post("/register")
      .type("form")
      .send({ _csrf: tr, nombre: "Zoe", email, password: "clave123", password2: "clave123" });
    const tl = await getCsrf(reg, "/dashboard");
    await reg.post("/logout").type("form").send({ _csrf: tl });

    const agent = request.agent(app);
    const token = await getCsrf(agent, "/login");
    const res = await agent
      .post("/login")
      .type("form")
      .send({ _csrf: token, email, password: "clave123" });
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/dashboard");
  });

  test("logout cierra la sesion y vuelve a proteger /dashboard", async () => {
    const agent = request.agent(app);
    const tr = await getCsrf(agent, "/register");
    await agent
      .post("/register")
      .type("form")
      .send({
        _csrf: tr,
        nombre: "Out",
        email: `out_${crypto.randomUUID()}@test.com`,
        password: "secret1",
        password2: "secret1",
      });
    assert.equal((await agent.get("/dashboard")).status, 200);

    const tl = await getCsrf(agent, "/dashboard");
    const out = await agent.post("/logout").type("form").send({ _csrf: tl });
    assert.equal(out.status, 302);
    assert.equal(out.headers.location, "/login");

    const after = await agent.get("/dashboard");
    assert.equal(after.status, 302);
    assert.equal(after.headers.location, "/login");
  });
});
