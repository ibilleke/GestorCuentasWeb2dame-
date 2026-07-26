import { Request, Response } from "express";
import * as Users from "../models/userModel";
import * as Gastos from "../models/gastoModel";

export function dashboard(req: Request, res: Response): void {
  const userId = req.session.userId!;
  const user = Users.buscarPorId(userId)!;
  const gastos = Gastos.listarPorUsuario(userId);
  const total = Gastos.totalGastado(userId);
  const balance = user.salario - total;

  res.render("dashboard", {
    titulo: "Panel",
    salario: user.salario,
    total,
    balance,
    gastos,
    cantidad: gastos.length,
  });
}

export function actualizarSalario(req: Request, res: Response): void {
  const userId = req.session.userId!;
  const salario = Number(req.body.salario);

  if (Number.isNaN(salario) || salario < 0) {
    req.session.flash = { tipo: "error", msg: "Salario invalido." };
    res.redirect("/dashboard");
    return;
  }

  Users.actualizarSalario(userId, salario);
  req.session.flash = { tipo: "ok", msg: "Salario actualizado." };
  res.redirect("/dashboard");
}
