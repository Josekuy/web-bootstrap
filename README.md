# Portfolio de José — React, Express y MySQL

Portfolio de diseño gráfico y desarrollo web con React, Vite, Bootstrap 5, CSS propio y Anime.js. El panel gestiona proyectos, ilustraciones, fotografías y el perfil de Sobre mí mediante una API Express y una base MySQL/MariaDB.

El servidor compartido está en **https://portfolio-jose.onrender.com**. Render sirve la web, la API y el panel; TiDB guarda los datos y Supabase las imágenes subidas. Git sincroniza el código entre sobremesa y portátil. Los datos, las imágenes y los secretos se gestionan por separado.

## Elegir cómo trabajar

Utiliza **Node 24.x**, igual que el despliegue de Render. Ejecuta los comandos desde la raíz del repositorio. En **PowerShell**, si `npm` falla porque bloquea `npm.ps1`, utiliza `npm.cmd` en todos los ejemplos: por ejemplo, `npm.cmd run dev:web`. No hace falta cambiar la política de ejecución.

| Necesidad | Configuración en este equipo | Arranque |
| --- | --- | --- |
| Editar la portada y gestionar el contenido compartido | `.env` con `API_PROXY_TARGET` apuntando a Render. | `npm run dev:web` |
| Probar cambios del backend o del código del panel | `.env` completo, MySQL y almacenamiento locales; `API_PROXY_TARGET` vacío. | `npm run dev` |
| Ejecutar la web publicada | Variables del servidor, TiDB, Supabase y frontend compilado. | Render ejecuta `npm start` según `render.yaml`. |

El `.env` mínimo y `.env.example` tienen distinto contenido porque cubren usos distintos. **La configuración mínima es suficiente para el primer modo**; las demás variables del ejemplo pertenecen al backend y sus scripts.

## Trabajo habitual desde los dos ordenadores

Este es el modo para editar el diseño, componentes y textos de la portada usando el contenido del servidor compartido.

En una instalación nueva, instala las versiones de `package-lock.json`:

```sh
npm ci
```

Crea un archivo llamado exactamente `.env` en la raíz de **cada ordenador**, junto a `package.json`, con esta línea:

```dotenv
API_PROXY_TARGET=https://portfolio-jose.onrender.com
```

No hace falta copiar el resto de `.env.example` para este modo. Si ya tienes un `.env` completo de otra instalación, conserva sus credenciales antes de sustituirlo. Puedes mantener ese archivo y ajustar solo `API_PROXY_TARGET` si quieres seguir guardando allí la configuración local.

Arranca Vite:

```sh
npm run dev:web
```

Abre **http://127.0.0.1:5173/**. Al guardar cambios en React, CSS o los textos de `src/data/contenido.js`, Vite actualiza la vista local. Las peticiones `/api` consultan el servidor de Render. Este modo requiere conexión a Internet, pero no MySQL/XAMPP ni credenciales de TiDB o Supabase en los ordenadores.

Para subir imágenes o gestionar proyectos, ilustraciones y fotografías, abre **http://127.0.0.1:5173/admin**, que redirige a **https://portfolio-jose.onrender.com/admin**. Accede con la cuenta ya creada en el servidor. Las imágenes se suben una sola vez a Supabase y sus datos se guardan en la base compartida; al publicarlas y recargar la portada se ven desde ambos equipos y en la web pública. **Las operaciones de este panel modifican el contenido real compartido**, incluidos borrados y cambios de estado.

El panel que se abre en Render utiliza el código desplegado. Para probar cambios locales en `src/admin/` o `server/`, sigue el modo de backend local de la siguiente sección. Los cambios de código de la portada tampoco se publican por guardarlos: deben subirse a Git y desplegarse en Render para aparecer en la web pública.

### Activar y editar Sobre mí

El panel compartido solo muestra la pestaña **Sobre mí** cuando Render sirve el código actualizado. El acceso desde Vite con `API_PROXY_TARGET` abre ese mismo panel. Para activar la pestaña en una instalación existente, aplica primero la migración `006_perfil.sql` y despliega la nueva versión. Consulta la [actualización de TiDB y Render](docs/datos-compartidos.md#usar-el-despliegue-existente). En una instalación de desarrollo con MySQL local basta con aplicar las migraciones mediante `npm run db:preparar` y arrancar `npm run dev`.

En `/admin#sobre-mi` puedes editar la biografía y ocultar o cambiar el retrato. Deja su URL vacía para usar la ilustración incluida. Añade y ordena experiencias con puesto, empresa y meses de inicio y fin. Un fin vacío indica «Actualidad». Cada habilidad tiene nombre, categoría profesional o personal y porcentaje de 0 a 100. Las habilidades personales se distinguen en azul.

En **Herramientas** puedes elegir un icono del catálogo o usar una URL HTTPS. El campo **Nivel** admite un porcentaje entero entre 0 y 100 y muestra una vista previa del círculo. Si lo dejas vacío, solo se muestran el icono y el nombre. Las herramientas guardadas antes de añadir este campo conservan su contenido. Si ya aplicaste la migración `006`, no necesitas otra para los porcentajes.

**Guardar Sobre mí** publica los cambios juntos. Recarga `/#sobre-mi` para verlos. Los apartados vacíos se ocultan. Si otro equipo ha guardado una versión más reciente, el editor conserva tus cambios en pantalla y avisa del conflicto.

### Después de un pull o al cambiar de equipo

1. Actualiza el código con `git pull`.
2. Ejecuta `npm ci` si es una instalación nueva o han cambiado las dependencias de `package.json` o `package-lock.json`.
3. Comprueba que el `.env` de ese equipo apunta al mismo servicio y ejecuta `npm run dev:web`. Reinicia Vite si cambias su configuración.

Git no descarga `.env`, `node_modules`, los registros de la base ni las imágenes subidas. Las publicaciones del panel se obtienen por la API y no requieren otro pull ni duplicar archivos entre ordenadores. Para este flujo no se ejecutan `configurar:local`, `db:preparar`, `admin:crear` ni las importaciones. Los cambios de esquema del servidor se preparan por separado siguiendo [Datos compartidos](docs/datos-compartidos.md).

## Backend y panel locales

Este modo permite probar el código de Express y del panel en el propio equipo. Requiere MySQL/MariaDB; la instalación local de referencia utiliza XAMPP con MariaDB 10.4 en el puerto 3306. Los datos e imágenes de esta instalación son independientes del servidor compartido.

### Preparar o recuperar el archivo de configuración

Si ya tenías una instalación local, recupera su `.env` completo y sus credenciales reales. Para una instalación nueva, instala las dependencias con `npm ci` y genera la configuración:

```sh
npm run configurar:local
```

Este comando crea `.env` a partir de `.env.example` y genera `SESSION_SECRET`, `DB_PASSWORD` y `ADMIN_CONTRASENA` sin imprimirlos. **Si `.env` ya existe, no lo sobrescribe ni añade variables**, aunque solo contenga `API_PROXY_TARGET`.

Para cambiar desde el archivo mínimo a una instalación local nueva, detén Vite, conserva el archivo mínimo renombrándolo a `.env.compartido` y, con el nombre `.env` libre, ejecuta `npm run configurar:local`. No uses `.env.local` como copia inactiva: Vite lo carga automáticamente, junto con los archivos del modo activo. Antes de volver al modo compartido, guarda el `.env` completo como `.env.backend` y recupera `.env.compartido` como `.env`. Ambas copias están ignoradas por Git; conserva cualquier copia anterior antes de reemplazarla.

En el archivo completo deja **`API_PROXY_TARGET=` vacío** para que Vite use Express local. Mantén `SERVER_ENV=development` e `IMAGE_STORAGE=local` para esta instalación. Revisa `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_TEST_NAME`, `DB_USER` y `DB_PASSWORD`; las dos bases deben tener nombres distintos. Ajusta `DB_ADMIN_USER` y `DB_ADMIN_PASSWORD` para preparar la base desde tu instalación de MySQL. `SESSION_SECRET` debe tener al menos 32 caracteres; el generador ya cumple ese requisito.

Una contraseña generada no sustituye la de un usuario de MySQL existente. `admin:crear` tampoco cambia la contraseña de una cuenta administrativa ya creada. Por eso, al recuperar una instalación, hay que conservar o restaurar sus credenciales en lugar de asumir que unos secretos nuevos actualizarán las cuentas.

### Preparar la base y arrancar

Inicia MySQL desde XAMPP. Con la configuración local completa:

```sh
npm run db:preparar
npm run admin:crear
```

La preparación crea la base, aplica migraciones y concede a la cuenta de la API permisos de lectura y escritura. La cuenta administrativa de BD solo se usa en esa preparación. `admin:crear` usa `ADMIN_USUARIO` y `ADMIN_CONTRASENA` del archivo local; si el usuario ya existe, conserva su contraseña.

Para migrar los cuatro proyectos originales a una instalación nueva, después de preparar la base:

```sh
npm run proyectos:importar
```

La importación no sobrescribe proyectos con un slug existente. Registra su aplicación para que repetir el comando conserve las ediciones y los borrados del panel, sin reintroducir los ejemplos. No es necesaria para crear tus propios proyectos desde cero.

Con MySQL activo en XAMPP, arranca la API y Vite juntos en una terminal:

```sh
npm run dev
```

Los mensajes llevan los prefijos `API` y `WEB`; `Ctrl+C` detiene ambos procesos. Si prefieres terminales separadas, usa `npm run api` y `npm run dev:web`. Detén las instancias anteriores antes de cambiar de modalidad para evitar ocupar dos veces los mismos puertos. Vite usa estrictamente el puerto 5173: si está ocupado avisa y termina, sin cambiar a otro origen que el panel no tenga permitido.

Abre `http://127.0.0.1:5173/` para la portada y `http://127.0.0.1:5173/admin` para el panel local. Con `API_PROXY_TARGET` vacío, Vite envía `/api` a Express en el puerto 3001. Consulta las credenciales iniciales en tu `.env`; no las copies en documentación ni en el código. `.env` y `server/storage/` están excluidos de Git. Una base nueva no recupera automáticamente el contenido ni las imágenes de Render.

`npm run dev` siempre intenta iniciar la API local: no selecciona el modo compartido por detectar `API_PROXY_TARGET`. Si conservas la URL remota, arrancará Express local pero Vite seguirá consultando Render. El archivo mínimo del modo compartido no permite iniciar Express porque le falta `SESSION_SECRET` y la conexión de BD.

Si aparece `ECONNREFUSED 127.0.0.1:3001`, el proxy de Vite no encuentra Express: revisa los mensajes `API`. Un fallo de conexión a `3306` corresponde a MySQL; comprueba que esté iniciado y que la conexión de `.env` sea correcta.

### Actualización de las galerías

Al actualizar una instalación local con migraciones pendientes, ejecuta `npm run db:preparar` antes de arrancar la aplicación. Este comando prepara MySQL local; para TiDB se utiliza el procedimiento `db:remota` de [Datos compartidos](docs/datos-compartidos.md). La migración `003` convierte la antigua colección de fotografías en **Ilustración**, conservando identificadores, textos, orden y estado. La nueva **Fotografía** comienza vacía y se administra por separado. Los archivos existentes se trasladan a `server/storage/ilustraciones/` comprobando su contenido antes de retirar la copia de origen. Repetir la preparación conserva las dos colecciones.

La portada muestra Ilustración y, a continuación, Fotografía. En `/admin` hay cuatro pestañas, Proyectos, Sobre mí, Ilustración y Fotografía. Para añadir contenido al book, selecciona Fotografía, sube una imagen, completa sus textos y guarda su estado como publicado.

## Qué configuración pertenece a cada entorno

| Archivo o ubicación | Uso |
| --- | --- |
| `.env` mínimo en cada ordenador | Solo `API_PROXY_TARGET` para Vite con la API compartida. No contiene credenciales de servidor. |
| `.env.example` | Plantilla completa para ejecutar el backend y sus scripts. Las contraseñas vacías no son una configuración lista para arrancar. |
| `.env` completo para backend local | Conexión MySQL, secreto de sesión, orígenes y almacenamiento locales; cuentas de preparación cuando se necesitan. |
| Variables de entorno de Render | Configuración de producción: conexión TiDB con TLS, secreto de sesión, orígenes HTTPS y acceso a Supabase. `render.yaml` enumera los campos del despliegue. |
| `.env.remoto`, solo para preparar o migrar el servidor | Configuración completa del destino para comandos con `node --env-file=.env.remoto ...`, descritos en [Datos compartidos](docs/datos-compartidos.md). Copiar el `.env` mínimo no basta. |

`API_PROXY_TARGET` configura únicamente el proxy de Vite; no configura la conexión de Express a la base ni se incorpora al React compilado. En Render, Express sirve web y API juntas, por lo que ese proxy no es necesario. Las claves `DB_*`, `SESSION_SECRET` y `SUPABASE_SECRET_KEY` pertenecen a Node y nunca deben llevar el prefijo `VITE_`.

Para Supabase, `SUPABASE_STORAGE_BUCKET` debe coincidir exactamente con el bucket existente. El despliegue de `render.yaml` y la plantilla usan **`PortfolioBootstrapReact`**. Si otra instalación utiliza un nombre distinto, conserva su bucket y configura ese nombre; cambiar la variable no mueve ni copia imágenes. En el modo compartido mínimo, esta variable se gestiona en Render.

La [guía del backend](docs/backend-fotografia.md) detalla las variables y sus funciones. La [guía de datos compartidos](docs/datos-compartidos.md) explica la preparación inicial, exportación, migraciones y despliegue; esos pasos no se repiten para trabajar cada día desde otro ordenador.

## Problemas habituales de configuración

| Síntoma | Qué revisar |
| --- | --- |
| Error que pide `SESSION_SECRET` al usar `npm run dev` | Con el `.env` mínimo utiliza `npm run dev:web`. Para ejecutar Express, prepara la configuración local completa. |
| `configurar:local` indica que ya existe `.env` | Conserva su contenido y no añade campos. Sigue el cambio de modo descrito arriba si necesitas generar una configuración local. |
| `/admin` abre Render y no muestra tus cambios del panel | Es el comportamiento del proxy compartido. Para desarrollar el panel, usa el backend local y deja `API_PROXY_TARGET` vacío. |
| `ECONNREFUSED 127.0.0.1:3001` | Vite apunta a una API local que no está arrancada. Comprueba si necesitas la URL compartida en `.env` o iniciar Express con su configuración completa. |
| Error de conexión a MySQL en el puerto 3306 | En modo local, inicia MySQL y comprueba sus credenciales. |
| La portada local no obtiene contenido compartido | Comprueba Internet y [la salud de la API](https://portfolio-jose.onrender.com/api/salud); debe responder con `datos.estado` igual a `disponible`. Reinicia Vite después de modificar `.env`. |
| El destino no cambia al editar `.env` | Comprueba variables de la terminal y archivos `.env.local` o del modo de Vite, que pueden tener prioridad. |
| Puerto 5173 ocupado | Detén la instancia anterior con `Ctrl+C` antes de arrancar otra; Vite no cambia automáticamente de puerto. |

## Contenido e interfaz

| Ubicación | Qué se mantiene ahí |
| --- | --- |
| `src/data/contenido.js` | Navegación, presentación, biografía inicial y contacto. |
| Panel `/admin`, sección Sobre mí | Biografía, retrato, trayectoria, habilidades y herramientas. |
| Panel `/admin`, sección Proyectos | Proyectos con resumen para la tarjeta y descripción detallada, tecnologías, portada, galería independiente de hasta 8 imágenes de detalle y enlaces opcionales. |
| Panel `/admin`, sección Ilustración | Obras del carrusel y sus metadatos. |
| Panel `/admin`, sección Fotografía | Imágenes del book fotográfico y sus metadatos. Proyectos y las dos galerías permiten ordenar, guardar borradores y publicar. |
| `src/data/proyectos.js` | Solo el contrato JSDoc; no contiene proyectos ni alimenta la portada. |
| `server/semillas/proyectos-iniciales.js` | Copia antigua consumida únicamente por `proyectos:importar`. |
| `src/data/fotografias.js` | Tipo JSDoc y colección vacía para usos explícitos de la vista; no alimenta la galería habitual. |
| `src/data/ilustraciones.js` | Tipo JSDoc de ilustración; el contenido habitual procede de su API. |

Los textos pendientes usan Lorem ipsum. Los correos y enlaces sin configurar se representan con `null` o listas vacías. Proyectos, ilustración y fotografía muestran carga, errores con reintento, paginación y estado vacío. Los cambios publicados desde el panel aparecen mediante la API sin recompilar la web.

«Ver proyecto» abre una ficha en un modal de Bootstrap 5, con cierre mediante su X, Escape o clic en el fondo y devolución del foco a la tarjeta. La portada puede ser un mockup y la ficha mostrar una o varias imágenes distintas del diseño completo, sin recortarlo. El panel permite añadir hasta 8 imágenes de detalle, ordenar, quitar y describir cada una. Si no se añade ninguna, la ficha utiliza la portada. `ProjectDetail.jsx` representa el modal mediante un portal y `ProjectCard.jsx` lo abre con los atributos oficiales de Bootstrap. Los enlaces opcionales solo aparecen cuando existen destinos válidos.

Para actualizar el esquema de una instalación local, ejecuta `npm run db:preparar`: la migración `004` añade la galería de proyectos sin cambiar sus portadas ni sus datos actuales. En el servidor compartido, las migraciones se aplican mediante el procedimiento remoto enlazado arriba.

La migración `005`, aplicada con el mismo comando, añade el resumen de la tarjeta sin modificar las descripciones anteriores. En el panel se edita un resumen breve de hasta 300 caracteres y una descripción detallada de hasta 5000 para la ficha. Si el resumen está vacío, la tarjeta muestra un extracto automático de hasta 180 caracteres. La descripción de la ficha conserva sus párrafos y saltos de línea.

`src/App.jsx` organiza las secciones y carga el panel al visitar `/admin`. `src/styles/theme.css` reúne las dos paletas y `admin.css` contiene los estilos del panel. La [guía visual](docs/diseno-visual.md) indica dónde ajustar la iluminación, el cristal de Proyectos y el marco de Fotografía.

Ilustración conserva la galería horizontal Swiper, ahora en `Ilustracion.jsx` y `src/styles/illustration.css`: deslizamiento táctil, flechas, contador y teclado mientras el foco está dentro. Conserva los encuadres y la posición al cargar más resultados, sin avance automático.

Fotografía utiliza un grid editorial irregular en `Fotografia.jsx` y `src/styles/photography.css`, con distintos tamaños y proporciones completas. En móvil se convierte en una columna. Al seleccionar una imagen se abre un visor modal con anterior/siguiente, teclado, Escape y devolución del foco. Ambas galerías respetan los temas claro y oscuro y el movimiento reducido.

Las funciones propias están en español. Se conservan los nombres de los archivos existentes, las clases CSS y las APIs externas. El tema usa `theme` en localStorage, `dark-mode` y `data-bs-theme` en `html`; respeta la preferencia del sistema cuando no hay elección guardada y se aplica antes de montar React. Las fuentes se cargan desde Google Fonts y las imágenes ilustrativas de proyectos desde Unsplash.

Los borradores de los tres recursos se protegen en la API y en la entrega de archivos subidos. Ilustración y Fotografía utilizan tablas y directorios independientes, con las mismas reglas de subida y acceso. Las portadas externas de proyectos solo admiten HTTPS; su disponibilidad y privacidad dependen del proveedor. El backend valida esas URL y no las descarga.

## Comprobaciones

### Código y modo compartido, sin base de datos

Estas comprobaciones funcionan con el `.env` mínimo y no requieren credenciales de TiDB o Supabase:

```sh
npm run lint
npm run build
npm run test:compartido
```

`test:compartido` verifica el proxy, el almacenamiento y la transferencia con servicios y datos de prueba; no conecta con las cuentas reales ni valida por sí solo la disponibilidad del despliegue.

### Integración del backend local

Con el `.env` completo del backend y MySQL activo, prepara una base de pruebas distinta de la del portfolio:

```sh
npm run db:pruebas
npm run test:api
```

`test:api` usa el ejecutor nativo de Node. La integración utiliza `DB_TEST_NAME`, crea sus propios registros y archivos temporales y limpia esos datos al terminar. No requiere tener arrancados Vite ni la API habitual.

### Navegador

Con Vite activo y acceso a la API configurada, comprueba la portada y las galerías:

```sh
npm run comprobar:navegador
npm run comprobar:ilustracion
npm run comprobar:galeria
```

`comprobar:ilustracion` verifica el carrusel y `comprobar:galeria` el book de Fotografía y su visor. Estos dos interceptan los listados en Chrome con imágenes sintéticas y no modifican los datos de MySQL.

Para comprobar las operaciones del panel utiliza **el backend y Vite locales**, `API_PROXY_TARGET` vacío y las credenciales `ADMIN_USUARIO` y `ADMIN_CONTRASENA` de esa instalación:

```sh
npm run comprobar:admin
npm run comprobar:admin:fotografia
npm run comprobar:proyectos
```

`comprobar:admin` recorre Ilustración, `comprobar:admin:fotografia` Fotografía y `comprobar:proyectos` Proyectos. Estos recorridos crean, publican, editan y eliminan sus propios datos temporales. No son una comprobación para ejecutar contra el contenido real de Render ni funcionan como recorrido local cuando `/admin` redirige al alojamiento.

Los comprobadores utilizan Chrome/Chromium instalado y un perfil temporal sin ventana; `CHROME_PATH` permite indicar su ejecutable y `PORTFOLIO_URL` cambiar la URL de Vite. Los recorridos administrativos usan las credenciales locales sin imprimirlas. La opción `--capturas` guarda capturas opcionales en una carpeta temporal al ejecutar los scripts con `node`.

## Compilación y despliegue

`npm run build` genera `dist/`. Después, `npm run preview` permite previsualizar esa compilación y utiliza el proxy `/api` configurado, pero no inicia Express. Con destino remoto, `/admin` abre el panel alojado. Para servir interfaz y API juntas se utiliza `npm start` con `NODE_ENV=production`, después de compilar y preparar la configuración HTTPS descrita en la guía del backend. `render.yaml` define la compilación y el arranque de Render; sus variables se configuran en el servicio, sin subir el `.env` de los ordenadores.

- [Datos compartidos, preparación inicial y despliegue](docs/datos-compartidos.md)
- [Backend de proyectos y fotografía: configuración y despliegue](docs/backend-fotografia.md)
- [Contrato de datos actual](docs/contrato-datos.md)
- [Guía de funciones y equivalencias](docs/guia-funciones.md)
- [Diagnóstico inicial y evolución](docs/informe-estado-portfolio.md)
