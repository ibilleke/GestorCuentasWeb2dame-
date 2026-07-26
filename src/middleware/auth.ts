import { Request, Response, NextFunction } from "express";
import { buscarPorId, User } from "../models/userModel";

// Ruta protegida: solo pasa si hay sesion activa.
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.session.userId) {
    req.session.flash = { tipo: "error", msg: "Debes iniciar sesion." };
    res.redirect("/login");
    return;
  }
  next();
}

// Si ya hay sesion, no dejar ver login/registro.
export function redirectIfAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.session.userId) {
    res.redirect("/dashboard");
    return;
  }
  next();
}

// Expone el usuario actual y el flash a todas las vistas.
export function cargarLocals(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let usuario: User | undefined;
  if (req.session.userId) {
    usuario = buscarPorId(req.session.userId);
  }
  res.locals.usuario = usuario ?? null;
  res.locals.flash = req.session.flash ?? null;
  req.session.flash = null;
  next();
}
