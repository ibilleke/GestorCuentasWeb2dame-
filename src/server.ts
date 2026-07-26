import app from "./app";
import { config } from "./config";

// Punto de entrada: arranca el servidor HTTP.
// La app (src/app.ts) se exporta aparte para poder testearla sin abrir un puerto.
app.listen(config.port, () => {
  console.log(`Gestor de gastos escuchando en http://localhost:${config.port}`);
});
