import { Request, Response } from "express";
import * as Gastos from "../models/gastoModel";

const CATEGORIAS = [
  "Comida",
  "Transporte",
  "Vivienda",
  "Servicios",
  "Ocio",
  "Salud",
  "Educacion",
  "Otros",
];

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

// READ (lista) — el dashboard ya muestra la lista; esta es la vista dedicada.
export function listar(req: Request, res: Response): void {
  const gastos = Gastos.listarPorUsuario(req.session.userId!);
  res.render("gastos/list", { titulo: "Mis gastos", gastos });
}

// CREATE (form)
export function mostrarCrear(_req: Request, res: Response): void {
  res.render("gastos/form", {
    titulo: "Nuevo gasto",
    accion: "/gastos",
    gasto: { descripcion: "", monto: "", categoria: "Otros", fecha: hoy() },
    categorias: CATEGORIAS,
    esEdicion: false,
  });
}

// CREATE (guardar)
export function crear(req: Request, res: Response): void {
  const userId = req.session.userId!;
  const { descripcion, monto, categoria, fecha } = parseBody(req);

  const error = validar(descripcion, monto);
  if (error) {
    res.status(400).render("gastos/form", {
      titulo: "Nuevo gasto",
      accion: "/gastos",
      gasto: { descripcion, monto: req.body.monto, categoria, fecha },
      categorias: CATEGORIAS,
      esEdicion: false,
      error,
    });
    return;
  }

  Gastos.crearGasto(userId, descripcion, monto, categoria, fecha);
  req.session.flash = { tipo: "ok", msg: "Gasto agregado." };
  res.redirect("/dashboard");
}

// UPDATE (form)
export function mostrarEditar(req: Request, res: Response): void {
  const userId = req.session.userId!;
  const gasto = Gastos.buscarPorId(Number(req.params.id), userId);
  if (!gasto) {
    req.session.flash = { tipo: "error", msg: "Gasto no encontrado." };
    res.redirect("/dashboard");
    return;
  }
  res.render("gastos/form", {
    titulo: "Editar gasto",
    accion: `/gastos/${gasto.id}?_method=PUT`,
    gasto,
    categorias: CATEGORIAS,
    esEdicion: true,
  });
}

// UPDATE (guardar)
export function actualizar(req: Request, res: Response): void {
  const userId = req.session.userId!;
  const id = Number(req.params.id);
  const { descripcion, monto, categoria, fecha } = parseBody(req);

  const error = validar(descripcion, monto);
  if (error) {
    res.status(400).render("gastos/form", {
      titulo: "Editar gasto",
      accion: `/gastos/${id}?_method=PUT`,
      gasto: { id, descripcion, monto: req.body.monto, categoria, fecha },
      categorias: CATEGORIAS,
      esEdicion: true,
      error,
    });
    return;
  }

  const ok = Gastos.actualizarGasto(id, userId, descripcion, monto, categoria, fecha);
  req.session.flash = ok
    ? { tipo: "ok", msg: "Gasto actualizado." }
    : { tipo: "error", msg: "Gasto no encontrado." };
  res.redirect("/dashboard");
}

// DELETE
export function eliminar(req: Request, res: Response): void {
  const userId = req.session.userId!;
  const ok = Gastos.eliminarGasto(Number(req.params.id), userId);
  req.session.flash = ok
    ? { tipo: "ok", msg: "Gasto eliminado." }
    : { tipo: "error", msg: "Gasto no encontrado." };
  res.redirect("/dashboard");
}

function parseBody(req: Request) {
  return {
    descripcion: String(req.body.descripcion ?? "").trim(),
    monto: Number(req.body.monto),
    categoria: CATEGORIAS.includes(String(req.body.categoria))
      ? String(req.body.categoria)
      : "Otros",
    fecha: String(req.body.fecha ?? "").trim() || hoy(),
  };
}

function validar(descripcion: string, monto: number): string | null {
  if (!descripcion) return "La descripcion es obligatoria.";
  if (Number.isNaN(monto) || monto <= 0) return "El monto debe ser mayor a 0.";
  return null;
}
