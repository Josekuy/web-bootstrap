import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { crearAplicacion } from "../src/app.js";
import { crearHashContrasena } from "../src/modules/auth/contrasenas.js";
import { crearPerfilVacio, validarPerfil } from "../src/modules/perfil/validacion.js";
import { guardarPerfil, leerPerfil } from "../src/modules/perfil/repositorio.js";

const puesto = { puesto: "Diseño", empresa: "Estudio", inicio: "2021-08", fin: "" };
const habilidad = { nombre: "Comunicación", tipo: "personal", porcentaje: 82 };
const programa = { nombre: "Figma", icono: "figma" };
const datos = {
  ...crearPerfilVacio(),
  descripcion: "Diseño y desarrollo.\n\nIlustración.",
  retrato: "https://example.org/retrato.webp",
  trayectoria: [puesto, { ...puesto, inicio: "2019-04", fin: "2021-06" }],
  habilidades: [habilidad, { nombre: "Diseño web", tipo: "profesional", porcentaje: 100 }],
  herramientas: [programa, { nombre: "Icono externo", icono: "https://example.org/icono.svg" }],
};

test("el perfil conserva el orden y admite las colecciones vacías, Unicode y ambos extremos del medidor", () => {
  const vacio = crearPerfilVacio();
  assert.deepEqual(validarPerfil(vacio), vacio);
  assert.deepEqual(validarPerfil({ ...datos, descripcion: "  Diseño y desarrollo.\r\n\r\nIlustración.  " }), datos);
  const lista = Array.from({ length: 40 }, (_, porcentaje) => ({ ...habilidad, porcentaje }));
  assert.deepEqual(validarPerfil({ ...datos, habilidades: lista }).habilidades, lista);
});

test("las herramientas sin nivel siguen siendo válidas y se distinguen de los niveles 0 y 100", async () => {
  const { revision, ...anterior } = datos;
  const pool = { execute: async () => [[{ revision: revision + 1, contenido: JSON.stringify(anterior) }]] };
  const perfil = await leerPerfil(pool);
  assert.deepEqual(perfil.herramientas, datos.herramientas);
  const herramientas = [programa, ...[0, 67, 100].map((porcentaje) => ({ ...programa, porcentaje }))];
  assert.deepEqual(validarPerfil({ ...perfil, herramientas }).herramientas, herramientas);
});

test("el perfil rechaza datos parciales, fechas incoherentes, porcentajes inválidos, HTML y URLs no seguras", () => {
  for (const cambios of [
    { revision: -1 }, { revision: "0" }, { extra: null }, { mostrarRetrato: 1 },
    { descripcion: "x".repeat(3001) }, { descripcion: "<img src=x>" },
    { retrato: "http://example.org/a" }, { retrato: "https://usuario@example.org/a" },
    { trayectoria: null }, { trayectoria: [null] }, { trayectoria: [{ ...puesto, fin: "2021-07" }] },
    { trayectoria: [{ ...puesto, inicio: "2022-13" }] }, { trayectoria: [{ ...puesto, empresa: "" }] },
    { habilidades: [{ ...habilidad, tipo: "otra" }] }, { habilidades: Array(41).fill(habilidad) },
    { habilidades: [{ nombre: "Diseño", tipo: "profesional" }] },
    ...[-1, 101, 0.1, "75", null].map((porcentaje) => ({ habilidades: [{ ...habilidad, porcentaje }] })),
    { herramientas: [{ ...programa, icono: "javascript:alert(1)" }] }, { herramientas: [{ nombre: "Sin icono" }] },
    { herramientas: [{ ...programa, nivel: 80 }] }, { herramientas: [{ ...programa, porcentaje: 0, extra: true }] },
    ...[-1, 101, 0.1, "75", null, undefined, false].map((porcentaje) => ({ herramientas: [{ ...programa, porcentaje }] })),
    { herramientas: [{ ...programa, icono: "https://example.org/" + "a".repeat(1000) }] },
  ]) {
    assert.throws(() => validarPerfil({ ...datos, ...cambios }), { estado: 400, codigo: "DATOS_NO_VALIDOS" });
  }
  assert.throws(() => validarPerfil({ revision: 1 }), { estado: 400 });
});

test("la validación mide el límite total en bytes UTF-8 y el repositorio distingue fallos de BD de conflictos", async () => {
  const nombre = "🌐".repeat(100);
  const grande = {
    ...datos,
    trayectoria: Array(40).fill({ ...puesto, puesto: nombre, empresa: nombre }),
    habilidades: Array(40).fill({ ...habilidad, nombre }),
    herramientas: Array(40).fill({ nombre, icono: "https://example.org/" + "a".repeat(800) }),
  };
  assert.throws(() => validarPerfil(grande), (error) => error.estado === 400 && Boolean(error.detalles.campos));
  await assert.rejects(guardarPerfil({ execute: async () => [{ affectedRows: 0 }] }, { ...datos, revision: 3 }), { estado: 409 });
  const fallo = new Error("Conexión perdida");
  await assert.rejects(guardarPerfil({ execute: async () => { throw fallo; } }, datos), fallo);
  await assert.rejects(leerPerfil({ execute: async () => [[{ revision: 1, contenido: "{}" }]] }), /perfil guardado/u);
});

// Únicamente se sustituye el pool. El enrutado, las cookies, la autenticación y CSRF son los de la aplicación.
function crearPoolAislado(cuenta) {
  const sesiones = new Map();
  let fila;
  return {
    async execute(sql, [a, b, c] = []) {
      if (sql.startsWith("SELECT datos, expira FROM sesiones")) return [sesiones.has(a) ? [sesiones.get(a)] : []];
      if (sql.startsWith("INSERT INTO sesiones")) sesiones.set(a, { datos: b, expira: c });
      else if (sql.startsWith("DELETE FROM sesiones")) sesiones.delete(a);
      else if (sql.startsWith("UPDATE sesiones")) sesiones.set(c, { datos: a, expira: b });
      else if (sql.includes("FROM usuarios_admin WHERE usuario")) return [a === cuenta.usuario ? [cuenta] : []];
      else if (sql.includes("FROM usuarios_admin WHERE id")) return [a === cuenta.id ? [{ id: a, usuario: cuenta.usuario }] : []];
      else if (sql.startsWith("SELECT revision, contenido FROM perfil")) return [fila ? [fila] : []];
      else if (sql.startsWith("INSERT INTO perfil")) {
        if (fila) throw Object.assign(new Error(), { code: "ER_DUP_ENTRY" });
        fila = { revision: 1, contenido: a };
      } else if (sql.startsWith("UPDATE perfil")) {
        assert.match(sql, /WHERE id = 1 AND revision = \?/u);
        if (fila?.revision !== b) return [{ affectedRows: 0 }];
        fila = { revision: b + 1, contenido: a };
      } else throw new Error("Consulta inesperada: " + sql);
      return [{ affectedRows: 1 }];
    },
  };
}

test("Sobre mí exige sesión y CSRF, oculta la URL privada y conserva la versión más reciente", { timeout: 30000 }, async (t) => {
  const contrasena = randomUUID();
  const usuario = "prueba_perfil";
  const pool = crearPoolAislado({ id: 1, usuario, activo: true, hash_contrasena: await crearHashContrasena(contrasena) });
  const origen = "http://localhost:5173";
  const configuracion = {
    produccion: false, confiarProxy: false, duracionSesion: 60000,
    secretoSesion: randomUUID(), nombreCookie: "perfil_prueba", origenes: [origen],
    directorioImagenesFotografias: tmpdir(), directorioImagenesIlustraciones: tmpdir(), directorioImagenesProyectos: tmpdir(),
  };
  const { app, almacenSesiones } = await crearAplicacion({ configuracion, pool });
  const servidor = app.listen(0, "127.0.0.1");
  t.after(() => {
    almacenSesiones.cerrar();
    servidor.close();
  });
  await once(servidor, "listening");
  const base = "http://127.0.0.1:" + servidor.address().port;
  const publicar = "/api/admin/sobre-mi";
  const publico = "/api/sobre-mi";
  let cookie;
  let token;

  async function solicitar(ruta, estado, cuerpo, metodo = cuerpo ? "PUT" : "GET") {
    const headers = { Origin: origen, "Content-Type": "application/json" };
    if (cookie) headers.Cookie = cookie;
    if (token) headers["X-CSRF-Token"] = token;
    const respuesta = await fetch(base + ruta, { method: metodo, headers, body: JSON.stringify(cuerpo) });
    const nuevo = respuesta.headers.get("set-cookie");
    if (nuevo) cookie = nuevo.split(";")[0];
    const json = await respuesta.json();
    assert.equal(respuesta.status, estado, json.error?.mensaje);
    assert.equal(respuesta.headers.get("cache-control"), "no-store");
    return json.datos ?? json.error;
  }

  assert.deepEqual(await solicitar(publico, 200), crearPerfilVacio());
  await solicitar(publicar, 401);
  await solicitar(publicar, 401, datos);
  token = (await solicitar("/api/admin/sesion", 200)).csrfToken;
  const acceso = await solicitar("/api/admin/login", 200, { usuario, contrasena }, "POST");
  assert.equal((await solicitar(publicar, 403, datos)).codigo, "CSRF_INVALIDO");
  token = acceso.csrfToken;
  await solicitar(publicar, 400, { revision: 0 });
  assert.deepEqual(await solicitar(publicar, 200), crearPerfilVacio());
  const primero = await solicitar(publicar, 200, datos);
  assert.deepEqual(primero, { ...datos, revision: 1 });
  assert.deepEqual(await solicitar(publico, 200), primero);
  assert.equal((await solicitar(publicar, 409, datos)).codigo, "PERFIL_CONFLICTO");
  const invalido = await solicitar(publicar, 400, { ...primero, herramientas: [{ ...programa, porcentaje: 101 }] });
  assert.ok(invalido.detalles["herramientas.0.porcentaje"]);
  const herramientas = [{ ...programa, porcentaje: 0 }, { ...primero.herramientas[1], porcentaje: 100 }];
  const segundo = await solicitar(publicar, 200, { ...primero, mostrarRetrato: false, habilidades: [], herramientas });
  assert.equal(segundo.revision, 2);
  assert.deepEqual(segundo.herramientas, herramientas);
  assert.equal((await solicitar(publicar, 409, primero)).codigo, "PERFIL_CONFLICTO");
  assert.deepEqual(await solicitar(publicar, 200), segundo);
  assert.deepEqual(await solicitar(publico, 200), { ...segundo, retrato: "" });
  await solicitar(publicar, 200, { ...segundo, herramientas: [programa] });
  assert.deepEqual((await solicitar(publico, 200)).herramientas, [programa]);
});
