import { Router } from "express";
import { guardarPerfil, leerPerfil } from "./repositorio.js";
import { validarPerfil } from "./validacion.js";

export function crearRutasPerfil({ pool, exigirAdmin, exigirCsrf }) {
  const rutas = Router();

  rutas.get("/api/sobre-mi", async (_solicitud, respuesta) => {
    const perfil = await leerPerfil(pool);
    // Ocultar el retrato conserva su dirección solo en el editor.
    respuesta.json({ datos: perfil.mostrarRetrato ? perfil : { ...perfil, retrato: "" } });
  });

  rutas.get("/api/admin/sobre-mi", exigirAdmin, async (_solicitud, respuesta) => {
    respuesta.json({ datos: await leerPerfil(pool) });
  });

  rutas.put("/api/admin/sobre-mi", exigirAdmin, exigirCsrf, async (solicitud, respuesta) => {
    const datos = validarPerfil(solicitud.body);
    respuesta.json({ datos: await guardarPerfil(pool, datos) });
  });

  return rutas;
}
