import { ErrorAplicacion } from "../../errores.js";

export const REVISION_MAXIMA = 4_294_967_295;

export function crearPerfilVacio() {
  return {
    revision: 0,
    descripcion: "",
    retrato: "",
    mostrarRetrato: true,
    trayectoria: [],
    habilidades: [],
    herramientas: [],
  };
}

function rechazar(campo, mensaje) {
  throw new ErrorAplicacion(400, "DATOS_NO_VALIDOS", "Revisa los datos de Sobre mí.", { [campo]: mensaje });
}

function comprobarCampos(objeto, nombres, ruta, opcionales = []) {
  if (!objeto || typeof objeto !== "object" || Array.isArray(objeto)
    || nombres.some((nombre) => !Object.hasOwn(objeto, nombre))
    || Object.keys(objeto).some((nombre) => !nombres.includes(nombre) && !opcionales.includes(nombre))) {
    rechazar(ruta, "Incluye todos los campos indicados, sin añadir otros.");
  }
}

function texto(valor, ruta, maximo = 100, opcional = false) {
  if (typeof valor !== "string") rechazar(ruta, "Debe ser un texto.");
  const limpio = valor.trim().replace(/\r\n/gu, "\n");
  const controles = [...limpio].some((caracter) => {
    const codigo = caracter.codePointAt(0);
    return codigo === 127 || (codigo < 32 && !(ruta === "descripcion" && [9, 10, 13].includes(codigo)));
  });
  if ((!opcional && !limpio) || [...limpio].length > maximo || controles || /<[^>]*>/u.test(limpio)) {
    rechazar(ruta, "Revisa el texto de " + ruta + ". Admite hasta " + maximo + " caracteres sin HTML.");
  }
  return limpio;
}

function urlHttps(valor, ruta) {
  let url;
  try {
    url = new URL(valor);
  } catch {
    rechazar(ruta, "Introduce una URL HTTPS válida.");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.href.length > 1000) {
    rechazar(ruta, "Introduce una URL HTTPS de hasta 1000 caracteres, sin credenciales.");
  }
  return url.href;
}

function mes(valor, ruta) {
  if (typeof valor !== "string" || !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/u.test(valor)) {
    rechazar(ruta, "Indica el año y el mes con el formato YYYY-MM.");
  }
  return valor;
}

function nivel(valor, ruta) {
  if (!Number.isInteger(valor) || valor < 0 || valor > 100) {
    rechazar(ruta + ".porcentaje", "El nivel debe ser un entero entre 0 y 100.");
  }
  return valor;
}

function lista(valor, nombre, normalizar) {
  if (!Array.isArray(valor) || valor.length > 40) rechazar(nombre, "Envía una lista de hasta 40 elementos.");
  return valor.map((fila, indice) => normalizar(fila, nombre + "." + indice));
}

// El perfil se edita completo. El orden de cada lista es el elegido en el panel.
export function validarPerfil(cuerpo) {
  comprobarCampos(cuerpo, Object.keys(crearPerfilVacio()), "campos");
  if (!Number.isInteger(cuerpo.revision) || cuerpo.revision < 0 || cuerpo.revision > REVISION_MAXIMA) {
    rechazar("revision", "Incluye el número de revisión obtenido al cargar el perfil.");
  }
  if (typeof cuerpo.mostrarRetrato !== "boolean") rechazar("mostrarRetrato", "Indica si se debe mostrar el retrato.");
  const retrato = texto(cuerpo.retrato, "retrato", 1000, true);
  const datos = {
    revision: cuerpo.revision,
    descripcion: texto(cuerpo.descripcion, "descripcion", 3000, true),
    retrato: retrato ? urlHttps(retrato, "retrato") : "",
    mostrarRetrato: cuerpo.mostrarRetrato,
    trayectoria: lista(cuerpo.trayectoria, "trayectoria", (fila, ruta) => {
      comprobarCampos(fila, ["puesto", "empresa", "inicio", "fin"], ruta);
      const inicio = mes(fila.inicio, ruta + ".inicio");
      const fin = fila.fin === "" ? "" : mes(fila.fin, ruta + ".fin");
      if (fin && fin < inicio) rechazar(ruta + ".fin", "El final no puede ser anterior al inicio.");
      return { puesto: texto(fila.puesto, ruta + ".puesto"), empresa: texto(fila.empresa, ruta + ".empresa"), inicio, fin };
    }),
    habilidades: lista(cuerpo.habilidades, "habilidades", (fila, ruta) => {
      comprobarCampos(fila, ["nombre", "tipo", "porcentaje"], ruta);
      const { tipo, porcentaje } = fila;
      if (!["profesional", "personal"].includes(tipo)) rechazar(ruta + ".tipo", "Selecciona profesional o personal.");
      return { nombre: texto(fila.nombre, ruta + ".nombre"), tipo, porcentaje: nivel(porcentaje, ruta) };
    }),
    herramientas: lista(cuerpo.herramientas, "herramientas", (fila, ruta) => {
      comprobarCampos(fila, ["nombre", "icono"], ruta, ["porcentaje"]);
      const icono = texto(fila.icono, ruta + ".icono", 1000);
      const herramienta = {
        nombre: texto(fila.nombre, ruta + ".nombre"),
        icono: /^[a-z0-9-]{1,60}$/u.test(icono) ? icono : urlHttps(icono, ruta + ".icono"),
      };
      // Un perfil anterior sin nivel debe seguir distinguiéndose de un 0 % explícito.
      if (Object.hasOwn(fila, "porcentaje")) herramienta.porcentaje = nivel(fila.porcentaje, ruta);
      return herramienta;
    }),
  };
  if (Buffer.byteLength(JSON.stringify(datos), "utf8") > 64 * 1024) {
    rechazar("campos", "El perfil no puede superar 64 KB.");
  }
  return datos;
}
