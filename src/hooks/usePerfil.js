import { useEffect, useState } from "react";
import { solicitarApi } from "../services/api";

export function usePerfil() {
  const [intento, establecerIntento] = useState(0);
  const [consulta, establecerConsulta] = useState({ perfil: null, error: false, cargando: true });

  useEffect(() => {
    const controlador = new AbortController();
    solicitarApi("/api/sobre-mi", { signal: controlador.signal }).then(({ datos }) => {
      if (controlador.signal.aborted) return;
      if (![datos?.trayectoria, datos?.habilidades, datos?.herramientas].every(Array.isArray)) {
        throw new Error("Perfil incompleto");
      }
      establecerConsulta({ perfil: datos, cargando: false, error: false });
    }).catch((error) => {
      if (controlador.signal.aborted) return;
      // Una portada local puede consultar el servidor anterior al despliegue de la nueva ruta.
      const sinRuta = error.estado === 404 && error.codigo === "RUTA_NO_ENCONTRADA";
      establecerConsulta({ perfil: null, cargando: false, error: !sinRuta });
    });
    return () => controlador.abort();
  }, [intento]);

  function reintentar() {
    establecerConsulta({ perfil: null, error: false, cargando: true });
    establecerIntento((anterior) => anterior + 1);
  }
  return { ...consulta, reintentar };
}
