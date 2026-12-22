import { useEffect, useRef, useState } from "react";
import { animate } from "animejs";
import { sobreMi } from "../data/contenido";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";
import { usePerfil } from "../hooks/usePerfil";
import { obtenerEnlaceWeb } from "../utils/enlaces";
import retratoProvisional from "../assets/perfil.webp";
import NivelHerramienta from "./NivelHerramienta";
import "../styles/perfil.css";

const formatoFecha = new Intl.DateTimeFormat("es-ES", { month: "short", year: "numeric", timeZone: "UTC" });
const tipos = { profesional: "Profesionales", personal: "Personales" };
const animaciones = {
  trayectoria: { x: [-12, 0], opacity: [0.35, 1] },
  nivel: { scaleX: [0, 1] },
  icono: { y: [12, 0], opacity: [0.4, 1], rotateX: [22, 0] },
};

function Fecha({ valor }) {
  return valor ? <time dateTime={valor}>{formatoFecha.format(new Date(valor + "-01T00:00:00Z"))}</time> : "Actualidad";
}

// Cada grupo se anima una vez al entrar en pantalla. El HTML ya muestra el valor final sin movimiento.
function useEntradaPerfil() {
  const contenedor = useRef(null);
  const reducido = useMovimientoReducido();
  useEffect(() => {
    if (reducido || !window.IntersectionObserver) return;
    const efectos = [];
    const observador = new IntersectionObserver((entradas) => {
      let demora = 0;
      for (const { target, isIntersecting } of entradas) {
        if (!isIntersecting) continue;
        observador.unobserve(target);
        const efecto = target.dataset.entrada === "anillo"
          ? { strokeDashoffset: [100, Number(target.getAttribute("stroke-dashoffset"))] }
          : animaciones[target.dataset.entrada];
        efectos.push(animate(target, { ...efecto, duration: 720, delay: demora, ease: "out(3)" }));
        demora = Math.min(demora + 65, 320);
      }
    });
    contenedor.current.querySelectorAll("[data-entrada]").forEach((elemento) => observador.observe(elemento));
    return () => {
      observador.disconnect();
      efectos.forEach((efecto) => efecto.revert());
    };
  }, [reducido]);
  return contenedor;
}

function Trayectoria({ puestos }) {
  const lista = useEntradaPerfil();
  return (
    <section className="perfil__trayectoria" aria-labelledby="perfil-trayectoria">
      <h3 id="perfil-trayectoria" className="perfil__subtitulo">Trayectoria</h3>
      <ol ref={lista} className="perfil__linea">
        {puestos.map(({ puesto, empresa, inicio, fin }, indice) => (
          <li key={indice} className={"perfil__hito" + (!fin ? " perfil__hito--actual" : "")}>
            <div data-entrada="trayectoria">
              <p className="perfil__fecha"><Fecha valor={inicio} /> — <Fecha valor={fin} /></p>
              <h4 className="perfil__puesto">{puesto}</h4>
              <p className="perfil__empresa">{empresa}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Niveles({ habilidades }) {
  const lista = useEntradaPerfil();
  return (
    <ul className="perfil__niveles" id="perfil-niveles" ref={lista}>
      {habilidades.map(({ nombre, porcentaje }, indice) => (
        <li key={indice}>
          <div className="perfil__rotulo">
            <span>{nombre}</span>
            <span className="perfil__porcentaje" aria-hidden="true">{porcentaje}%</span>
          </div>
          <div className="perfil__barra" role="meter" aria-label={nombre} aria-valuenow={porcentaje}
            aria-valuemin="0" aria-valuemax="100">
            <span data-entrada="nivel" style={{ width: porcentaje + "%" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Habilidades({ habilidades }) {
  const [tipo, elegirTipo] = useState(habilidades[0].tipo);
  const presentes = Object.keys(tipos).filter((clave) => habilidades.some((item) => item.tipo === clave));
  return (
    <section className="perfil__habilidades" data-tipo={tipo} aria-labelledby="perfil-habilidades">
      <h3 className="perfil__subtitulo" id="perfil-habilidades">Habilidades</h3>
      {presentes.length > 1 ? (
        <div className="perfil__tipos" role="group" aria-label="Tipo de habilidad">
          {presentes.map((clave) => (
            <button type="button" key={clave} aria-pressed={tipo === clave} aria-controls="perfil-niveles"
              onClick={() => elegirTipo(clave)}>{tipos[clave]}</button>
          ))}
        </div>
      ) : <p className="perfil__tipo">{tipos[tipo]}</p>}
      <Niveles key={tipo} habilidades={habilidades.filter((item) => item.tipo === tipo)} />
    </section>
  );
}

function Herramientas({ herramientas }) {
  const lista = useEntradaPerfil();
  return (
    <section className="perfil__herramientas" aria-labelledby="perfil-herramientas">
      <h3 className="perfil__subtitulo" id="perfil-herramientas">Herramientas</h3>
      <ul className="perfil__programas" ref={lista}>
        {herramientas.map(({ nombre, icono, porcentaje }, indice) => (
          <li key={indice} data-entrada="icono">
            <NivelHerramienta icono={icono} nombre={nombre} porcentaje={porcentaje} />
            <span>{nombre}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Retrato({ ruta }) {
  const [fallida, establecerFallida] = useState(null);
  const enlace = obtenerEnlaceWeb(ruta);
  const personalizado = enlace?.startsWith("https:") && enlace !== fallida;
  return (
    <div className="perfil__retrato">
      <img src={personalizado ? enlace : retratoProvisional} alt={personalizado ? "Retrato de José" : ""}
        onError={personalizado ? () => establecerFallida(enlace) : undefined}
        width="720" height="720" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
    </div>
  );
}

export default function SobreMi({ datos = sobreMi }) {
  const { perfil, cargando, error, reintentar } = usePerfil();
  const descripcion = perfil?.revision ? perfil.descripcion : datos.descripcion;
  // En una visita directa el navegador busca el ancla antes de que React la monte.
  useEffect(() => {
    if (window.location.hash === "#sobre-mi" && window.scrollY === 0) {
      document.getElementById("sobre-mi")?.scrollIntoView({ behavior: "instant" });
    }
  }, []);

  return (
    <section className="content-section perfil" id="sobre-mi" aria-labelledby="sobre-mi-titulo">
      <div className="container">
        <header className="perfil__cabecera">
          <div>
            <p className="content-section__eyebrow">{datos.etiqueta}</p>
            <h2 className="content-section__title" id="sobre-mi-titulo">{datos.titulo}</h2>
            {descripcion && <p className="content-section__text perfil__bio">{descripcion}</p>}
          </div>
          {!cargando && !error && perfil?.mostrarRetrato !== false && <Retrato ruta={perfil?.retrato} />}
        </header>
        {cargando && <p className="visually-hidden" role="status">Cargando perfil…</p>}
        {error && <div role="alert" className="perfil__error">
          No se ha podido cargar el perfil completo.
          <button type="button" className="btn btn-outline-secondary" onClick={reintentar}>Reintentar</button>
        </div>}
        {perfil && (
          <>
            {(perfil.trayectoria.length > 0 || perfil.habilidades.length > 0) && (
              <div className="perfil__columnas">
                {perfil.trayectoria.length > 0 && <Trayectoria puestos={perfil.trayectoria} />}
                {perfil.habilidades.length > 0 && <Habilidades habilidades={perfil.habilidades} />}
              </div>
            )}
            {perfil.herramientas.length > 0 && <Herramientas herramientas={perfil.herramientas} />}
          </>
        )}
      </div>
    </section>
  );
}
