import { Router } from "express";
import rateLimit from "express-rate-limit";
import { config } from "../config";
import * as Auth from "../controllers/authController";
import { redirectIfAuth, requireAuth } from "../middleware/auth";

const router = Router();

// Anti brute-force: limita intentos de login/registro por IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: config.authRateLimit, // intentos por ventana (configurable)
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: "Demasiados intentos. Espera unos minutos e intenta de nuevo.",
});

router.get("/register", redirectIfAuth, Auth.mostrarRegistro);
router.post("/register", authLimiter, redirectIfAuth, Auth.registrar);
router.get("/login", redirectIfAuth, Auth.mostrarLogin);
router.post("/login", authLimiter, redirectIfAuth, Auth.login);
router.post("/logout", requireAuth, Auth.logout);

export default router;
