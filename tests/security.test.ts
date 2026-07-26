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

describe("Cabeceras de seguridad (helmet)", () => {
  test("expone CSP, X-Frame-Options y nosniff; oculta X-Powered-By", async () => {
    const res = await request(app).get("/login");
    assert.ok(res.headers["content-security-policy"], "falta Content-Security-Policy");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-frame-options"], "SAMEORIGIN");
    assert.equal(res.headers["x-powered-by"], undefined);
  });

  test("la cookie de sesion es httpOnly, sameSite=Lax y no usa el nombre por defecto", async () => {
    const agent = request.agent(app);
    const token = await getCsrf(agent, "/register");
    const res = await agent
      .post("/register")
      .type("form")
      .send({
        _csrf: token,
        nombre: "Cookie",
        email: `cookie_${crypto.randomUUID()}@test.com`,
        password: "secret1",
        password2: "secret1",
      });
    const setCookie = res.headers["set-cookie"];
    assert.ok(setCookie, "deberia enviar Set-Cookie");
    const raw = Array.isArray(setCookie) ? setCookie.join(";") : String(setCookie);
    assert.match(raw, /sid=/); // nombre personalizado, no connect.sid
    assert.doesNotMatch(raw, /connect\.sid/);
    assert.match(raw, /HttpOnly/i);
    assert.match(raw, /SameSite=Lax/i);
  });
});

describe("Proteccion CSRF", () => {
  test("POST sin token CSRF es rechazado con 403", async () => {
    const res = await request(app)
      .post("/register")
      .type("form")
      .send({
        nombre: "SinToken",
        email: `x_${crypto.randomUUID()}@test.com`,
        password: "secret1",
        password2: "secret1",
      });
    assert.equal(res.status, 403);
    assert.match(res.text, /CSRF/);
  });

  test("POST con token CSRF invalido es rechazado con 403", async () => {
    const agent = request.agent(app);
    await getCsrf(agent, "/register"); // crea sesion con token real
    const res = await agent
      .post("/register")
      .type("form")
      .send({
        _csrf: "0000000000000000000000000000000000000000000000000000000000000000",
        nombre: "TokenMalo",
        email: `y_${crypto.randomUUID()}@test.com`,
        password: "secret1",
        password2: "secret1",
      });
    assert.equal(res.status, 403);
  });

  test("POST con token CSRF valido es aceptado", async () => {
    const agent = request.agent(app);
    const token = await getCsrf(agent, "/register");
    const res = await agent
      .post("/register")
      .type("form")
      .send({
        _csrf: token,
        nombre: "TokenBueno",
        email: `z_${crypto.randomUUID()}@test.com`,
        password: "secret1",
        password2: "secret1",
      });
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/dashboard");
  });
});
