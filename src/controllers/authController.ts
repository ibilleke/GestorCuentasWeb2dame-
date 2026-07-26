import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import * as Users from "../models/userModel";
import { User } from "../models/userModel";

export function mostrarRegistro(_req: Request, res: Response): void {
  res.render("auth/register", { titulo: "Registro", datos: {} });
}

export function registrar(req: Request, res: Response): void {
  const nombre = String(req.body.nombre ?? "").trim();
  const email = String(req.body.email ?? "").trim().toLowerCase();
  const password = String(req.body.password ?? "");
  const password2 = String(req.body.password2 ?? "");

  const datos = { nombre, email };

  if (!nombre || !email || !password) {
    res.status(400).render("auth/register", {
      titulo: "Registro",
      error: "Todos los campos son obligatorios.",
      datos,
    });
    return;
  }
  if (password.length < 6) {
    res.status(400).render("auth/register", {
      titulo: "Registro",
      error: "La contrasena debe tener al menos 6 caracteres.",
      datos,
    });
    return;
  }
  if (password !== password2) {
    res.status(400).render("auth/register", {
      titulo: "Registro",
      error: "Las contrasenas no coinciden.",
      datos,
    });
    return;
  }
  if (Users.buscarPorEmail(email)) {
    res.status(400).render("auth/register", {
      titulo: "Registro",
      error: "Ese email ya esta registrado.",
      datos,
    });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  const user = Users.crearUsuario(nombre, email, hash);

  iniciarSesion(req, res, user, "Cuenta creada. Bienvenido!");
}

export function mostrarLogin(_req: Request, res: Response): void {
  res.render("auth/login", { titulo: "Iniciar sesion", datos: {} });
}

export function login(req: Request, res: Response): void {
  const email = String(req.body.email ?? "").trim().toLowerCase();
  const password = String(req.body.password ?? "");
  const datos = { email };

  const user = Users.buscarPorEmail(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).render("auth/login", {
      titulo: "Iniciar sesion",
      error: "Email o contrasena incorrectos.",
      datos,
    });
    return;
  }

  iniciarSesion(req, res, user, `Hola de nuevo, ${user.nombre}.`);
}

// Regenera el ID de sesion tras autenticar (previene session fixation)
// y luego guarda los datos del usuario.
function iniciarSesion(
  req: Request,
  res: Response,
  user: User,
  msg: string
): void {
  req.session.regenerate((err) => {
    if (err) {
      console.error(err);
      res.status(500).render("error", {
        titulo: "Error",
        codigo: 500,
        mensaje: "No se pudo iniciar la sesion.",
      });
      return;
    }
    req.session.userId = user.id;
    req.session.userNombre = user.nombre;
    req.session.flash = { tipo: "ok", msg };
    res.redirect("/dashboard");
  });
}

export function logout(req: Request, res: Response): void {
  req.session.destroy(() => {
    res.redirect("/login");
  });
}
