import { before, after, describe, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import type { Express } from "express";
import { loadApp, cleanupDb, getCsrf, registrarUsuario } from "./setup";
import type { Agent } from "./setup";

let app: Express;

before(async () => {
  app = await loadApp();
});
after(cleanupDb);

// Devuelve el id del primer gasto listado en el dashboard, o null si no hay.
function primerGastoId(html: string): number | null {
  const m = html.match(/\/gastos\/(\d+)\/editar/);
  return m ? Number(m[1]) : null;
}

async function crearGasto(
  agent: Agent,
  datos: { descripcion: string; monto: number; categoria?: string; fecha?: string }
): Promise<number> {
  const token = await getCsrf(agent, "/gastos/nuevo");
  const res = await agent
    .post("/gastos")
    .type("form")
    .send({
      _csrf: token,
      descripcion: datos.descripcion,
      monto: String(datos.monto),
      categoria: datos.categoria ?? "Otros",
      fecha: datos.fecha ?? "2026-07-22",
    });
  assert.equal(res.status, 302);
  const dash = await agent.get("/dashboard");
  const id = primerGastoId(dash.text);
  assert.ok(id, "deberia existir un gasto tras crearlo");
  return id;
}

describe("CRUD de gastos", () => {
  test("crear gasto: aparece en el dashboard", async () => {
    const agent = request.agent(app);
    await registrarUsuario(agent);
    await crearGasto(agent, { descripcion: "Supermercado", monto: 150.5, categoria: "Comida" });

    const dash = await agent.get("/dashboard");
    assert.match(dash.text, /Supermercado/);
    assert.match(dash.text, /150\.50/);
  });

  test("crear gasto con monto invalido (0) devuelve 400", async () => {
    const agent = request.agent(app);
    await registrarUsuario(agent);
    const token = await getCsrf(agent, "/gastos/nuevo");
    const res = await agent
      .post("/gastos")
      .type("form")
      .send({ _csrf: token, descripcion: "Malo", monto: "0", categoria: "Otros", fecha: "2026-07-22" });
    assert.equal(res.status, 400);
  });

  test("crear gasto sin descripcion devuelve 400", async () => {
    const agent = request.agent(app);
    await registrarUsuario(agent);
    const token = await getCsrf(agent, "/gastos/nuevo");
    const res = await agent
      .post("/gastos")
      .type("form")
      .send({ _csrf: token, descripcion: "", monto: "10", categoria: "Otros", fecha: "2026-07-22" });
    assert.equal(res.status, 400);
  });

  test("editar gasto: refleja los cambios", async () => {
    const agent = request.agent(app);
    await registrarUsuario(agent);
    const id = await crearGasto(agent, { descripcion: "Original", monto: 100 });

    const token = await getCsrf(agent, `/gastos/${id}/editar`);
    const res = await agent
      .post(`/gastos/${id}?_method=PUT`)
      .type("form")
      .send({
        _csrf: token,
        descripcion: "Modificado",
        monto: "222.22",
        categoria: "Ocio",
        fecha: "2026-07-22",
      });
    assert.equal(res.status, 302);

    const dash = await agent.get("/dashboard");
    assert.match(dash.text, /Modificado/);
    assert.match(dash.text, /222\.22/);
    assert.doesNotMatch(dash.text, /Original/);
  });

  test("eliminar gasto: desaparece del dashboard", async () => {
    const agent = request.agent(app);
    await registrarUsuario(agent);
    const id = await crearGasto(agent, { descripcion: "Borrar", monto: 50 });

    const token = await getCsrf(agent, "/dashboard");
    const res = await agent.post(`/gastos/${id}?_method=DELETE`).type("form").send({ _csrf: token });
    assert.equal(res.status, 302);

    const dash = await agent.get("/dashboard");
    assert.doesNotMatch(dash.text, /Borrar/);
  });

  test("balance = salario - total de gastos", async () => {
    const agent = request.agent(app);
    await registrarUsuario(agent);

    const ts = await getCsrf(agent, "/dashboard");
    await agent.post("/salario").type("form").send({ _csrf: ts, salario: "1000" });
    await crearGasto(agent, { descripcion: "Renta", monto: 300 });

    const dash = await agent.get("/dashboard");
    assert.match(dash.text, /\$1000\b/); // salario, sin decimales
    assert.match(dash.text, /\$300\b/); // total gastado
    assert.match(dash.text, /\$700\b/); // balance
    assert.doesNotMatch(dash.text, /\.00/); // enteros no muestran .00
  });

  test("aislamiento: un usuario no puede borrar el gasto de otro", async () => {
    const userA = request.agent(app);
    await registrarUsuario(userA, "Usuario A");
    const idA = await crearGasto(userA, { descripcion: "GastoDeA", monto: 999 });

    const userB = request.agent(app);
    await registrarUsuario(userB, "Usuario B");
    const tokenB = await getCsrf(userB, "/dashboard");
    const del = await userB
      .post(`/gastos/${idA}?_method=DELETE`)
      .type("form")
      .send({ _csrf: tokenB });
    assert.equal(del.status, 302); // redirige con flash "no encontrado"

    // El gasto de A sigue existiendo.
    const dashA = await userA.get("/dashboard");
    assert.match(dashA.text, /GastoDeA/);
    // B no ve el gasto de A.
    const dashB = await userB.get("/dashboard");
    assert.doesNotMatch(dashB.text, /GastoDeA/);
  });

  test("aislamiento: editar gasto ajeno redirige sin modificar", async () => {
    const userA = request.agent(app);
    await registrarUsuario(userA, "Duena A");
    const idA = await crearGasto(userA, { descripcion: "SoloA", monto: 40 });

    const userB = request.agent(app);
    await registrarUsuario(userB, "Intruso B");
    const editForm = await userB.get(`/gastos/${idA}/editar`);
    assert.equal(editForm.status, 302); // no encontrado para B -> redirect

    const dashA = await userA.get("/dashboard");
    assert.match(dashA.text, /SoloA/);
  });
});
