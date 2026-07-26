import { Request, Response, NextFunction } from "express";
import crypto from "crypto";

const MUTATING: Record<string, true> = {
  POST: true,
  PUT: true,
  PATCH: true,
  DELETE: true,
};

// Sincroniza un token CSRF por sesion y lo expone a las vistas.
export function csrfToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
}

// Valida el token en peticiones que cambian estado (patron synchronizer token).
export function csrfProtect(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!MUTATING[req.method]) {
    next();
    return;
  }

  const enviado = String(
    (req.body && req.body._csrf) || req.get("x-csrf-token") || ""
  );
  const esperado = req.session.csrfToken || "";

  const a = Buffer.from(enviado);
  const b = Buffer.from(esperado);
  const valido =
    a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!valido) {
    res.status(403).render("error", {
      titulo: "Peticion invalida",
      codigo: 403,
      mensaje: "Token CSRF invalido o ausente. Recarga la pagina e intenta de nuevo.",
    });
    return;
  }

  next();
}
