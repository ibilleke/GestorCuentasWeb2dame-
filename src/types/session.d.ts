import "express-session";

declare module "express-session" {
  interface SessionData {
    userId?: number;
    userNombre?: string;
    csrfToken?: string;
    flash?: { tipo: "error" | "ok"; msg: string } | null;
  }
}
