import crypto from "crypto";
import fs from "fs";
import path from "path";

// Carga variables desde .env (si existe) usando el loader nativo de Node.
const ENV_FILE = path.resolve(__dirname, "..", ".env");
if (fs.existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

const isProd = process.env.NODE_ENV === "production";

// El secreto de sesion nunca se hardcodea. En produccion es obligatorio;
// en desarrollo se genera uno efimero si no esta definido.
let sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  if (isProd) {
    throw new Error(
      "SESSION_SECRET es obligatorio en produccion. Definelo en el entorno o en .env"
    );
  }
  sessionSecret = crypto.randomBytes(32).toString("hex");
}

export const config = {
  isProd,
  port: Number(process.env.PORT) || 3000,
  sessionSecret,
  // Cookie segura (solo HTTPS) automatica en produccion; override con COOKIE_SECURE.
  cookieSecure: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === "true"
    : isProd,
  // Confia en el proxy inverso (X-Forwarded-*) para que 'secure' funcione tras un LB.
  trustProxy: process.env.TRUST_PROXY === "true" || isProd,
  // Intentos de login/registro por IP en 15 min (override con AUTH_RATE_LIMIT).
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 10,
};
