import { useState } from "react";
import { herramientasDisponibles } from "../data/herramientas";
import { obtenerEnlaceWeb } from "../utils/enlaces";

function Simbolo({ icono, nombre }) {
  switch (icono) {
    case "figma":
      return <>
        <path fill="#f24e1e" d="M24 0v16h-8a8 8 0 0 1 0-16Z" />
        <path fill="#ff7262" d="M24 0h8a8 8 0 0 1 0 16h-8Z" />
        <path fill="#a259ff" d="M24 16v16h-8a8 8 0 0 1 0-16Z" />
        <circle fill="#1abcfe" cx="32" cy="24" r="8" />
        <path fill="#0acf83" d="M24 32v8a8 8 0 1 1-8-8Z" />
      </>;
    case "vscode":
      return <>
        <path fill="#0065a9" d="M34 2 3 30q-2 2 0 4l4 4 28-20 11-11Z" />
        <path fill="#007acc" d="m34 46-31-28q-2-2 0-4l4-4 28 20 11 11Z" />
        <path fill="#1f9cf0" d="M34 2q2-1 4 0l7 4q2 1 2 3v30q0 2-2 3l-7 4q-2 1-4 0Z" />
      </>;
    case "react":
      return <g stroke="#18bce8" strokeWidth="2.1" fill="none">
        {[0, 60, 120].map((angulo) => <ellipse key={angulo} cx="24" cy="24" rx="22.5" ry="8.5" transform={`rotate(${angulo} 24 24)`} />)}
        <circle cx="24" cy="24" r="3" fill="#18bce8" />
      </g>;
    case "git":
      return <>
        <rect x="6.5" y="6.5" width="35" height="35" rx="4" fill="#f05033" transform="rotate(45 24 24)" />
        <path d="m15 9 19 19M23 17v18" stroke="white" fill="none" strokeWidth="3" />
        <g fill="white"><circle cx="23" cy="17" r="3.5" /><circle cx="23" cy="35" r="3.5" /><circle cx="34" cy="28" r="3.5" /></g>
      </>;
    case "wordpress":
      return <>
        <circle cx="24" cy="24" r="23" fill="#21759b" />
        <circle cx="24" cy="24" r="20" fill="none" stroke="white" strokeWidth="1.5" />
        <text x="24" y="35" fill="white" textAnchor="middle" fontSize="33" fontWeight="bold" fontFamily="Georgia, serif">W</text>
      </>;
    default: {
      const entrada = herramientasDisponibles.find((elemento) => elemento.id === icono);
      return <>
        <rect x="1" y="1" width="46" height="46" rx="10" fill={entrada?.fondo || "var(--color-text)"} />
        <text x="24" y="33" fill={entrada?.tinta || "var(--color-bg)"} fontFamily="Arial, sans-serif"
          fontWeight="bold" fontSize="25" textAnchor="middle" letterSpacing="-1">
          {entrada?.sigla || Array.from(nombre.trim()).slice(0, 2).join("").toUpperCase()}
        </text>
      </>;
    }
  }
}

// El nombre aparece junto al icono. Si la imagen externa falla, se muestran las iniciales.
export default function IconoHerramienta({ icono, nombre = "" }) {
  const [fallida, establecerFallida] = useState(null);
  const url = obtenerEnlaceWeb(icono);
  if (url?.startsWith("https:") && url !== fallida) {
    return <img src={url} alt="" width="48" height="48" loading="lazy"
      decoding="async" referrerPolicy="no-referrer" onError={() => establecerFallida(url)} />;
  }
  return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false">
    <Simbolo icono={icono} nombre={nombre} />
  </svg>;
}
