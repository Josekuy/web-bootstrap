import { ErrorAplicacion } from "../../errores.js";
import { crearPerfilVacio, REVISION_MAXIMA, validarPerfil } from "./validacion.js";

function conflictoPerfil() {
  return new ErrorAplicacion(409, "PERFIL_CONFLICTO", "Sobre mí ha cambiado desde que lo abriste. Recarga los datos antes de guardar.");
}

export async function leerPerfil(pool) {
  const [filas] = await pool.execute("SELECT revision, contenido FROM perfil WHERE id = 1");
  if (!filas.length) return crearPerfilVacio();
  try {
    const contenido = JSON.parse(filas[0].contenido);
    const revision = Number(filas[0].revision);
    if (revision < 1 || Object.hasOwn(contenido, "revision")) throw new TypeError();
    return validarPerfil({ ...contenido, revision });
  } catch {
    // Un documento almacenado inválido es un fallo del servidor, no de la solicitud GET.
    throw new Error("El documento de perfil guardado no es válido.");
  }
}

// La revisión evita sobrescribir desde un equipo lo que se acaba de guardar en el otro.
export async function guardarPerfil(pool, datos) {
  const { revision, ...contenido } = datos;
  if (revision >= REVISION_MAXIMA) {
    throw new ErrorAplicacion(409, "PERFIL_REVISION_AGOTADA", "No se puede incrementar la revisión de Sobre mí.");
  }
  const serializado = JSON.stringify(contenido);
  if (revision === 0) {
    try {
      await pool.execute("INSERT INTO perfil (id, revision, contenido) VALUES (1, 1, ?)", [serializado]);
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") throw conflictoPerfil();
      throw error;
    }
  } else {
    const [resultado] = await pool.execute(
      "UPDATE perfil SET contenido = ?, revision = revision + 1 WHERE id = 1 AND revision = ?",
      [serializado, revision],
    );
    if (!resultado.affectedRows) throw conflictoPerfil();
  }
  return { ...datos, revision: revision + 1 };
}
