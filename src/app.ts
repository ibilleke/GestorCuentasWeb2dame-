import express, { Request, Response, NextFunction } from "express";
import session from "express-session";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";

import { config } from "./config";
import "./db"; // inicializa la base de datos y el esquema
import { cargarLocals, requireAuth } from "./middleware/auth";
import { csrfToken, csrfProtect } from "./middleware/csrf";
import authRoutes from "./routes/authRoutes";
import gastoRoutes from "./routes/gastoRoutes";
import * as Dashboard from "./controllers/dashboardController";

const ROOT = path.resolve(__dirname, "..");
const app = express();

// Detras de un proxy inverso: confia en X-Forwarded-* para que 'secure' funcione.
if (config.trustProxy) {
  app.set("trust proxy", 1);
}

// --- Seguridad y logging ---
app.use(helmet()); // cabeceras seguras: CSP, X-Frame-Options, HSTS, etc.
if (process.env.NODE_ENV !== "test") {
  app.use(morgan(config.isProd ? "combined" : "dev")); // logging de peticiones
}

// --- Motor de vistas (HTML renderizado en el servidor) ---
const expressLayouts = require("express-ejs-layouts");
app.set("view engine", "ejs");
app.set("views", path.join(ROOT, "views"));
app.use(expressLayouts);
app.set("layout", "layout");

// Formato de dinero: sin decimales cuando el monto es entero; con 2 cuando hace falta.
app.locals.money = (n: number): string =>
  Number.isInteger(n) ? String(n) : n.toFixed(2);

// --- Middlewares base ---
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(express.static(path.join(ROOT, "public")));

// Method override: los forms HTML solo mandan GET/POST; ?_method=PUT|DELETE.
app.use((req: Request, _res: Response, next: NextFunction) => {
  const m = req.query._method;
  if (req.method === "POST" && typeof m === "string") {
    req.method = m.toUpperCase();
  }
  next();
});

// --- Sesiones ---
app.use(
  session({
    name: "sid", // evita el nombre por defecto 'connect.sid' (fingerprinting)
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // sin acceso desde JavaScript (mitiga XSS robo de cookie)
      sameSite: "lax", // mitiga CSRF; 'lax' permite navegacion top-level
      secure: config.cookieSecure, // solo HTTPS en produccion
      maxAge: 1000 * 60 * 60 * 24, // 1 dia
    },
  })
);

// Expone usuario actual y mensajes flash a las vistas.
app.use(cargarLocals);

// --- CSRF (synchronizer token) ---
app.use(csrfToken); // asegura token en sesion + lo expone a las vistas
app.use(csrfProtect); // valida token en POST/PUT/PATCH/DELETE

// --- Rutas ---
app.get("/", (req: Request, res: Response) => {
  res.redirect(req.session.userId ? "/dashboard" : "/login");
});

app.use("/", authRoutes);
app.get("/dashboard", requireAuth, Dashboard.dashboard);
app.post("/salario", requireAuth, Dashboard.actualizarSalario);
app.use("/gastos", gastoRoutes);

// --- 404 ---
app.use((_req: Request, res: Response) => {
  res.status(404).render("error", {
    titulo: "No encontrado",
    codigo: 404,
    mensaje: "La pagina que buscas no existe.",
  });
});

// --- Manejo de errores (no filtra stack traces al usuario) ---
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).render("error", {
    titulo: "Error",
    codigo: 500,
    mensaje: "Ocurrio un error interno.",
  });
});

export default app;
