import IconoHerramienta from "./IconoHerramienta";
import "../styles/nivel-herramienta.css";

// El mismo indicador sirve como vista previa en el panel y como medidor en la portada.
export default function NivelHerramienta({ icono, nombre, porcentaje }) {
  const conNivel = Number.isInteger(porcentaje) && porcentaje >= 0 && porcentaje <= 100;
  return (
    <span className="nivel-herramienta">
      {conNivel && (
        <svg className="nivel-herramienta__anillo" viewBox="0 0 100 100" fill="none"
          strokeWidth="4" aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r="47" stroke="var(--color-border)" />
          {porcentaje > 0 && (
            <circle data-entrada="anillo" cx="50" cy="50" r="47" pathLength="100"
              stroke="var(--color-accent)" strokeLinecap={porcentaje < 99 ? "round" : "butt"}
              strokeDasharray="100" strokeDashoffset={100 - porcentaje} />
          )}
        </svg>
      )}
      <span className="nivel-herramienta__centro">
        <IconoHerramienta icono={icono} nombre={nombre} />
        {conNivel && (
          <span className="nivel-herramienta__valor" role="meter" aria-label={nombre}
            aria-valuemin="0" aria-valuemax="100" aria-valuenow={porcentaje}>
            {porcentaje}%
          </span>
        )}
      </span>
    </span>
  );
}
