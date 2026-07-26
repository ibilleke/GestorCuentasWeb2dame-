import { Router } from "express";
import * as Gastos from "../controllers/gastoController";
import { requireAuth } from "../middleware/auth";

const router = Router();

// Todas las rutas de gastos son protegidas.
router.use(requireAuth);

router.get("/", Gastos.listar);
router.get("/nuevo", Gastos.mostrarCrear);
router.post("/", Gastos.crear);
router.get("/:id/editar", Gastos.mostrarEditar);
router.put("/:id", Gastos.actualizar);
router.delete("/:id", Gastos.eliminar);

export default router;
