import { useEffect, useRef, useState } from "react";
import NivelHerramienta from "../components/NivelHerramienta";
import { sobreMi } from "../data/contenido";
import { herramientasDisponibles } from "../data/herramientas";
import retratoProvisional from "../assets/perfil.webp";
import { solicitarApi } from "../services/api";
import { obtenerEnlaceWeb } from "../utils/enlaces";
import "../styles/admin-perfil.css";

const ruta = "/api/admin/sobre-mi";
const limite = 40;
const colecciones = [
  {
    clave: "trayectoria", titulo: "Trayectoria", singular: "experiencia",
    ayuda: "Ordena los puestos como quieras mostrarlos. Deja el mes de fin vacío si continúas en ese puesto.",
    inicial: { puesto: "", empresa: "", inicio: "", fin: "" },
  },
  {
    clave: "habilidades", titulo: "Habilidades", singular: "habilidad",
    ayuda: "Elige la categoría y el porcentaje de cada habilidad. El nivel se muestra en una barra animada.",
    inicial: { nombre: "", tipo: "profesional", porcentaje: 50 },
  },
  {
    clave: "herramientas", titulo: "Herramientas", singular: "herramienta",
    ayuda: "Elige un icono o una imagen por URL HTTPS. Indica un nivel de 0 a 100 o deja el campo vacío para mostrar solo el icono.",
    inicial: { nombre: "", icono: herramientasDisponibles[0].id },
  },
];

function urlDeImagen(valor) {
  const enlace = obtenerEnlaceWeb(valor);
  return enlace?.startsWith("https://") && enlace.length <= 1000 ? enlace : null;
}

// Un campo vacío oculta el medidor. El valor cero sí representa un nivel.
function nivelOpcional(valor) {
  return valor == null || valor === "" ? undefined : Number(valor);
}

// La clave de React sigue a la fila cuando cambia de posición. Solo se usa en el editor.
function prepararPerfil(datos) {
  if (!Number.isSafeInteger(datos?.revision) || datos.revision < 0
    || typeof datos.descripcion !== "string" || typeof datos.retrato !== "string" || typeof datos.mostrarRetrato !== "boolean"
    || !colecciones.every(({ clave, inicial }) => Array.isArray(datos[clave])
      && datos[clave].every((fila) => Object.keys(inicial).every((campo) => typeof fila?.[campo] === typeof inicial[campo])))) {
    throw new Error("No se ha podido leer el contenido de Sobre mí. Vuelve a intentarlo.");
  }
  const perfil = { ...datos, descripcion: datos.revision === 0 ? sobreMi.descripcion : datos.descripcion };
  for (const { clave } of colecciones) {
    perfil[clave] = datos[clave].map((fila) => ({ ...fila, idLocal: crypto.randomUUID() }));
  }
  return perfil;
}

function datosParaGuardar(perfil) {
  const datos = { ...perfil };
  for (const { clave, inicial } of colecciones) {
    datos[clave] = perfil[clave].map((fila) => {
      const entrada = Object.fromEntries(
        Object.keys(inicial).map((campo) => [campo, campo === "porcentaje" ? Number(fila[campo]) : fila[campo].trim()])
      );
      if (clave === "herramientas") entrada.porcentaje = nivelOpcional(fila.porcentaje);
      return entrada;
    });
  }
  return datos;
}

function irAlApartado(clave) {
  const titulo = document.getElementById(`perfil-${clave}-titulo`);
  titulo.focus({ preventScroll: true });
  titulo.scrollIntoView({ block: "start" });
}

function Presentacion({ perfil, cambiar }) {
  const imagen = urlDeImagen(perfil.retrato);
  const [fallida, establecerFallida] = useState(null);
  return (
    <section className="admin__bloque" aria-labelledby="perfil-presentacion-titulo">
      <h2 id="perfil-presentacion-titulo" tabIndex={-1}>Presentación</h2>
      <div className="mb-3">
        <label className="form-label" htmlFor="perfil-descripcion">Descripción</label>
        <textarea id="perfil-descripcion" name="descripcion" className="form-control" rows={5} maxLength={3000}
          value={perfil.descripcion} onChange={(evento) => cambiar("descripcion", evento.target.value)}
          aria-describedby="perfil-descripcion-ayuda" />
        <p id="perfil-descripcion-ayuda" className="form-text">Hasta 3000 caracteres. Puedes usar saltos de línea.</p>
      </div>
      <div className="form-check mb-3">
        <input id="perfil-mostrar-retrato" name="mostrarRetrato" type="checkbox" className="form-check-input"
          checked={perfil.mostrarRetrato} onChange={(evento) => cambiar("mostrarRetrato", evento.target.checked)} />
        <label className="form-check-label" htmlFor="perfil-mostrar-retrato">Mostrar retrato</label>
      </div>
      <label className="form-label" htmlFor="perfil-retrato">URL del retrato (opcional)</label>
      <input id="perfil-retrato" name="retrato" type="url" className="form-control" maxLength={1000}
        value={perfil.retrato} onChange={(evento) => cambiar("retrato", evento.target.value)} aria-describedby="perfil-retrato-ayuda" />
      <p id="perfil-retrato-ayuda" className="form-text">Usa una URL HTTPS. Si la dejas vacía se utiliza la ilustración del portfolio.</p>
      {perfil.mostrarRetrato && <>
        <img className="admin-perfil__retrato" src={imagen && imagen !== fallida ? imagen : retratoProvisional}
          onError={imagen ? () => establecerFallida(imagen) : undefined} referrerPolicy="no-referrer" alt="Vista previa del retrato" />
        {imagen && imagen === fallida && <p role="status">No se puede cargar tu imagen. Se muestra la ilustración provisional.</p>}
      </>}
    </section>
  );
}

function CamposFila({ coleccion, fila, actualizar }) {
  const id = (campo) => `perfil-${coleccion}-${campo}-${fila.idLocal}`;
  const campo = (nombre) => ({
    id: id(nombre), name: nombre, value: fila[nombre] ?? "",
    onChange: (evento) => actualizar(nombre, evento.target.value),
  });
  const nombre = (clave, titulo) => (
    <div>
      <label className="form-label" htmlFor={id(clave)}>{titulo} *</label>
      <input {...campo(clave)} className="form-control" required maxLength={100} pattern=".*\S.*" />
    </div>
  );

  if (coleccion === "trayectoria") {
    return <>
      {nombre("puesto", "Puesto")}
      {nombre("empresa", "Empresa")}
      <div>
        <label className="form-label" htmlFor={id("inicio")}>Inicio *</label>
        <input {...campo("inicio")} className="form-control" type="month" required placeholder="AAAA-MM"
          pattern="[0-9]{4}-(0[1-9]|1[0-2])" min="0001-01" max={fila.fin || "9999-12"} />
      </div>
      <div>
        <label className="form-label" htmlFor={id("fin")}>Fin (vacío si continúa)</label>
        <input {...campo("fin")} className="form-control" type="month" placeholder="AAAA-MM"
          pattern="[0-9]{4}-(0[1-9]|1[0-2])" min={fila.inicio || "0001-01"} max="9999-12" />
      </div>
    </>;
  }
  if (coleccion === "habilidades") {
    return <>
      {nombre("nombre", "Nombre")}
      <div>
        <label className="form-label" htmlFor={id("tipo")}>Tipo</label>
        <select {...campo("tipo")} className="form-select">
          <option value="profesional">Profesional</option>
          <option value="personal">Personal</option>
        </select>
      </div>
      <div className="admin-perfil__ancho">
        <label className="form-label" htmlFor={id("porcentaje")}>Nivel *</label>
        <div className="admin-perfil__porcentaje">
          <input {...campo("porcentaje")} type="number" className="form-control" min={0} max={100} step={1} required
            aria-describedby={id("unidad")} />
          <span id={id("unidad")}>%</span>
          <progress data-tipo={fila.tipo} max={100} value={Math.min(100, Math.max(0, Number(fila.porcentaje) || 0))}
            aria-label={`Nivel de ${fila.nombre || "la habilidad"}`} />
        </div>
      </div>
    </>;
  }
  const catalogo = herramientasDisponibles.some((herramienta) => herramienta.id === fila.icono);
  return <>
    {nombre("nombre", "Nombre")}
    <div>
      <label className="form-label" htmlFor={id("icono")}>Icono *</label>
      <select {...campo("icono")} value={catalogo ? fila.icono : ""} className="form-select">
        {herramientasDisponibles.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
        <option value="">Imagen por URL HTTPS</option>
      </select>
    </div>
    {!catalogo && <div className="admin-perfil__ancho">
      <label className="form-label" htmlFor={id("url")}>URL HTTPS del icono *</label>
      <input id={id("url")} name="iconoUrl" type="url" className="form-control" required maxLength={1000}
        value={fila.icono} onChange={(evento) => actualizar("icono", evento.target.value)} />
    </div>}
    <div className="admin-perfil__nivel-herramienta admin-perfil__ancho">
      <div>
        <label className="form-label" htmlFor={id("porcentaje")}>Nivel (opcional)</label>
        <div className="admin-perfil__porcentaje">
          <input {...campo("porcentaje")} type="number" className="form-control" min={0} max={100} step={1}
            placeholder="0–100" aria-describedby={id("unidad")} />
          <span id={id("unidad")}>%</span>
        </div>
      </div>
      <NivelHerramienta icono={catalogo || urlDeImagen(fila.icono) ? fila.icono : ""}
        nombre={fila.nombre || "Herramienta"} porcentaje={nivelOpcional(fila.porcentaje)} />
    </div>
  </>;
}

function Coleccion({ configuracion, filas, cambiar }) {
  const { clave, titulo, singular, ayuda, inicial } = configuracion;
  const focoPendiente = useRef("");
  const id = (campo, fila) => `perfil-${clave}-${campo}-${fila.idLocal}`;
  const primerCampo = (fila) => id(clave === "trayectoria" ? "puesto" : "nombre", fila);
  const idAnadir = `perfil-${clave}-anadir`;

  useEffect(() => {
    if (focoPendiente.current) {
      document.getElementById(focoPendiente.current)?.focus();
      focoPendiente.current = "";
    }
  }, [filas]);

  function anadir() {
    if (filas.length >= limite) return;
    const nueva = { ...inicial, idLocal: crypto.randomUUID() };
    focoPendiente.current = primerCampo(nueva);
    cambiar(clave, [...filas, nueva]);
  }

  function quitar(posicion) {
    const siguiente = filas[posicion + 1] || filas[posicion - 1];
    focoPendiente.current = siguiente ? primerCampo(siguiente) : idAnadir;
    cambiar(clave, filas.filter((_, indice) => indice !== posicion));
  }

  function mover(posicion, sentido) {
    const destino = posicion + sentido;
    if (destino < 0 || destino >= filas.length) return;
    const nuevas = [...filas];
    [nuevas[posicion], nuevas[destino]] = [nuevas[destino], nuevas[posicion]];
    const accion = destino === 0 || (sentido > 0 && destino < filas.length - 1) ? "bajar" : "subir";
    focoPendiente.current = id(accion, nuevas[destino]);
    cambiar(clave, nuevas);
  }

  function actualizar(posicion, campo, valor) {
    const nuevas = [...filas];
    nuevas[posicion] = { ...nuevas[posicion], [campo]: valor };
    cambiar(clave, nuevas);
  }

  return (
    <section className="admin__bloque" data-coleccion={clave} aria-labelledby={`perfil-${clave}-titulo`}>
      <h2 id={`perfil-${clave}-titulo`} tabIndex={-1}>{titulo}</h2>
      <p className="admin__texto">{ayuda}</p>
      <ol className="admin-perfil__lista">
        {filas.map((fila, posicion) => (
          <li key={fila.idLocal} className="admin-perfil__fila" data-fila={clave}>
            <h3 className="admin-perfil__titulo-fila">{singular} {posicion + 1}</h3>
            <div className="admin-perfil__campos">
              <CamposFila coleccion={clave} fila={fila} actualizar={(campo, valor) => actualizar(posicion, campo, valor)} />
            </div>
            <div className="admin__acciones mt-3">
              <button type="button" className="btn btn-sm btn-outline-secondary" id={id("subir", fila)}
                disabled={posicion === 0} onClick={() => mover(posicion, -1)}
                aria-label={`Subir ${singular} ${posicion + 1} en el orden`}>Subir</button>
              <button type="button" className="btn btn-sm btn-outline-secondary" id={id("bajar", fila)}
                disabled={posicion === filas.length - 1} onClick={() => mover(posicion, 1)}
                aria-label={`Bajar ${singular} ${posicion + 1} en el orden`}>Bajar</button>
              <button type="button" className="btn btn-sm btn-outline-danger" id={id("quitar", fila)}
                onClick={() => quitar(posicion)} aria-label={`Quitar ${singular} ${posicion + 1}`}>Quitar</button>
            </div>
          </li>
        ))}
      </ol>
      <p className="form-text">{filas.length} de {limite} {singular === "habilidad" ? "habilidades" : singular + "s"}.</p>
      <button id={idAnadir} type="button" className="btn btn-outline-secondary" disabled={filas.length >= limite}
        onClick={anadir}>Añadir {singular}</button>
    </section>
  );
}

export default function GestionPerfil({ activo, bloqueado, csrfToken, alRecuperarAcceso, alCambiarOcupado }) {
  const [perfil, establecerPerfil] = useState(null);
  const [cargando, establecerCargando] = useState(false);
  const [carga, solicitarCarga] = useState(0);
  const [errorCarga, establecerErrorCarga] = useState("");
  const [guardando, establecerGuardando] = useState(false);
  const [hayCambios, establecerHayCambios] = useState(false);
  const [conflicto, establecerConflicto] = useState(false);
  const [confirmarRecarga, establecerConfirmarRecarga] = useState(false);
  const [error, establecerError] = useState("");
  const [exito, establecerExito] = useState("");
  const cargaCompletada = useRef(-1);
  const operacion = useRef(null);
  const aviso = useRef(null);
  const cancelarRecarga = useRef(null);
  const deshabilitado = !activo || bloqueado || cargando || guardando;

  useEffect(() => {
    if (!activo || carga === cargaCompletada.current) return;
    const controlador = new AbortController();
    async function cargarPerfil() {
      establecerCargando(true);
      establecerErrorCarga("");
      try {
        const { datos } = await solicitarApi(ruta, { signal: controlador.signal });
        if (controlador.signal.aborted) return;
        establecerPerfil(prepararPerfil(datos));
        cargaCompletada.current = carga;
        establecerHayCambios(false);
        establecerConflicto(false);
        establecerError("");
        establecerExito("");
      } catch (fallo) {
        if (controlador.signal.aborted) return;
        const recuperado = await alRecuperarAcceso(fallo, controlador.signal);
        if (!controlador.signal.aborted && !recuperado) establecerErrorCarga(fallo.message);
      } finally {
        if (!controlador.signal.aborted) establecerCargando(false);
      }
    }
    cargarPerfil();
    return () => controlador.abort();
  }, [activo, carga, alRecuperarAcceso]);

  useEffect(() => () => operacion.current?.abort(), []);
  useEffect(() => {
    if (activo && (exito || error)) aviso.current?.focus();
  }, [activo, exito, error]);
  useEffect(() => {
    if (activo && confirmarRecarga) cancelarRecarga.current?.focus();
  }, [activo, confirmarRecarga]);

  function recargar() {
    establecerConfirmarRecarga(false);
    solicitarCarga((valor) => valor + 1);
  }

  function cambiar(campo, valor) {
    establecerPerfil((anterior) => ({ ...anterior, [campo]: valor }));
    establecerHayCambios(true);
    establecerConfirmarRecarga(false);
    establecerExito("");
    if (!conflicto) establecerError("");
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (deshabilitado || !hayCambios || conflicto || operacion.current) return;
    if (perfil.retrato.trim() && !urlDeImagen(perfil.retrato)) {
      establecerError("El retrato debe usar una URL HTTPS válida de hasta 1000 caracteres y sin credenciales.");
      return;
    }
    const invalida = perfil.herramientas.findIndex(({ icono }) =>
      !herramientasDisponibles.some((herramienta) => herramienta.id === icono) && !urlDeImagen(icono));
    if (invalida !== -1) {
      establecerError(`Elige un icono para la herramienta ${invalida + 1} o introduce una URL HTTPS sin credenciales.`);
      return;
    }
    const controlador = new AbortController();
    operacion.current = controlador;
    establecerConfirmarRecarga(false);
    establecerGuardando(true);
    establecerError("");
    alCambiarOcupado(true);
    try {
      const { datos } = await solicitarApi(ruta, {
        method: "PUT", body: datosParaGuardar(perfil), csrfToken, signal: controlador.signal,
      });
      if (controlador.signal.aborted) return;
      establecerPerfil(prepararPerfil(datos));
      establecerHayCambios(false);
      establecerExito("Se han guardado los cambios en Sobre mí.");
    } catch (fallo) {
      if (controlador.signal.aborted) return;
      if (fallo.estado === 409) {
        establecerConflicto(true);
        establecerError("Hay una versión más reciente de Sobre mí. Copia los cambios que quieras conservar antes de cargar la versión guardada.");
      } else {
        const recuperado = await alRecuperarAcceso(fallo, controlador.signal);
        if (!controlador.signal.aborted && !recuperado) {
          establecerError(Object.values(fallo.detalles || {})[0] || fallo.message);
        }
      }
    } finally {
      operacion.current = null;
      if (!controlador.signal.aborted) {
        establecerGuardando(false);
        alCambiarOcupado(false);
      }
    }
  }

  return (
    <div className="admin-perfil" aria-busy={cargando || guardando}>
      {cargando && <p role="status">Cargando Sobre mí…</p>}
      {errorCarga && <div role="alert" className="alert alert-danger">
        <p>{errorCarga}</p>
        <button type="button" className="btn btn-outline-secondary" disabled={deshabilitado}
          onClick={() => hayCambios ? establecerConfirmarRecarga(true) : recargar()}>Reintentar</button>
      </div>}
      {error && <p ref={aviso} className="alert alert-danger" role="alert" tabIndex={-1}>{error}</p>}
      {exito && <p ref={aviso} className="alert alert-success" role="status" tabIndex={-1}>{exito}</p>}
      {perfil && <form id="formulario-perfil" onSubmit={guardar}>
        <fieldset disabled={deshabilitado}>
          <legend className="visually-hidden">Editar Sobre mí</legend>
          {confirmarRecarga && <div className="admin__confirmacion" role="group" aria-labelledby="perfil-confirmar-recarga">
            <p id="perfil-confirmar-recarga">¿Quieres descartar los cambios pendientes y recuperar la versión guardada?</p>
            <div className="admin__acciones">
              <button type="button" ref={cancelarRecarga} className="btn btn-outline-secondary"
                onClick={() => establecerConfirmarRecarga(false)}>Cancelar</button>
              <button type="button" className="btn btn-danger" onClick={recargar}>Descartar y recargar</button>
            </div>
          </div>}
          <div className="admin-perfil__controles">
            <div className="admin-perfil__barra">
              <p className="admin__texto mb-0" role="status">{hayCambios ? "Hay cambios sin guardar." : "Estás viendo la versión guardada."}</p>
              <div className="admin__acciones">
                <button id="perfil-guardar" type="submit" className="btn btn-primary"
                  disabled={!hayCambios || conflicto}>{guardando ? "Guardando…" : "Guardar Sobre mí"}</button>
                <button id="perfil-recargar" type="button" className="btn btn-outline-secondary"
                  onClick={() => hayCambios ? establecerConfirmarRecarga(true) : recargar()}>Cargar versión guardada</button>
              </div>
            </div>
            <nav className="admin__acciones admin-perfil__atajos" aria-label="Apartados de Sobre mí">
              <button type="button" className="btn btn-sm btn-outline-secondary"
                onClick={() => irAlApartado("presentacion")}>Presentación</button>
              {colecciones.map(({ clave, titulo }) => <button key={clave} type="button" className="btn btn-sm btn-outline-secondary"
                onClick={() => irAlApartado(clave)}>{titulo} ({perfil[clave].length})</button>)}
            </nav>
          </div>
          <p className="admin__texto">Los cambios se publican al guardar. Los apartados vacíos se ocultan. Los campos con * son obligatorios.</p>
          <Presentacion perfil={perfil} cambiar={cambiar} />
          {colecciones.map((configuracion) => <Coleccion key={configuracion.clave} configuracion={configuracion}
            filas={perfil[configuracion.clave]} cambiar={cambiar} />)}
          <div className="admin__acciones mt-4">
            <button id="perfil-guardar-final" type="submit" className="btn btn-primary"
              disabled={!hayCambios || conflicto}>{guardando ? "Guardando…" : "Guardar Sobre mí"}</button>
          </div>
        </fieldset>
      </form>}
    </div>
  );
}
