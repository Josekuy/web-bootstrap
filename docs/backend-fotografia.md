# Backend de proyectos, Sobre mí, ilustración y fotografía

La portada obtiene proyectos, perfil, ilustraciones y fotografías mediante Express 5 y MySQL/MariaDB. El panel `/admin` permite gestionar los cuatro recursos. Para desarrollar la interfaz con la API compartida y un `.env` mínimo, sigue el [arranque del README](../README.md).

El flujo para compartir contenido entre equipos usando Render Free, TiDB y un bucket privado de Supabase está en [Datos compartidos](datos-compartidos.md). El almacenamiento local continúa siendo la opción por defecto. `IMAGE_STORAGE=supabase` sustituye las operaciones de archivo por almacenamiento remoto privado y conserva las comprobaciones de publicación y sesión de la API.

## Arquitectura

```mermaid
flowchart LR
    React["React: proyectos, ilustración, fotografía y /admin"] -->|"/api, mismo origen"| Express["Express"]
    Express --> BD["MySQL: proyectos, tecnologías, ilustraciones, fotografías y acceso"]
    Express --> Archivos["Almacenamiento privado de imágenes"]
```

| Ubicación | Responsabilidad |
| --- | --- |
| `server/src/inicio.js` | Comprueba BD, prepara los archivos de las galerías antes de iniciar HTTP y cierra recursos al detenerse. |
| `server/src/app.js` | Cabeceras, orígenes, límites, sesiones, rutas y errores. |
| `server/src/modules/auth/` | Contraseñas, sesión MySQL y comprobación de acceso y CSRF. |
| `server/src/modules/galerias/` | Rutas, validación y CRUD compartidos con recursos permitidos explícitamente, más migración de archivos. |
| `server/src/modules/fotografias/`, `server/src/modules/ilustraciones/` | Adaptadores de cada colección con tablas, rutas e imágenes independientes. |
| `server/src/modules/proyectos/` | CRUD de proyectos, portadas y relaciones ordenadas con tecnologías. |
| `server/src/modules/imagenes/` | Procesamiento y entrega autorizada de archivos. |
| `server/migrations/` | Cambios versionados de esquema. |
| `src/services/api.js`, `src/hooks/useGaleriaPublica.js`, `src/hooks/useFotografias.js`, `src/hooks/useIlustraciones.js`, `src/hooks/useProyectos.js` | Peticiones del navegador y paginación pública. |
| `server/src/modules/perfil/` | Validación, lecturas y guardado por revisión en la tabla `perfil` de la migración `006_perfil.sql`. |
| `src/admin/` | Acceso y cuatro secciones. `GestionPerfil` edita Sobre mí. `GestionGaleria`, `FormularioObra` y `ListadoObras` comparten la gestión de ilustraciones y fotografías. |
| `server/semillas/proyectos-iniciales.js` | Datos antiguos para importación; no se incluyen como fuente de la portada. |

La API usa un pool de conexiones y una cuenta con permisos DML (`SELECT`, `INSERT`, `UPDATE`, `DELETE`). Las sesiones se guardan en BD, las contraseñas mediante scrypt con sal aleatoria y la cookie es HttpOnly y SameSite Strict. En producción también es Secure. El login cambia el identificador de sesión y renueva el token CSRF.

`Ilustracion.jsx` conserva el carrusel Swiper y el contenido de la antigua sección Fotografía. La nueva `Fotografia.jsx` muestra un book con imágenes completas y visor ampliado mediante `<dialog>`. Comparten el contrato de metadatos, pero consultan colecciones distintas y mantienen su propia paginación.

## Preparación y comandos

Se recomienda Node 24.x, la misma rama configurada en Render. MySQL/MariaDB es necesario para ejecutar el backend local; la instalación de referencia utiliza XAMPP con MariaDB 10.4 en el puerto 3306. En PowerShell, si se bloquea `npm.ps1`, utiliza `npm.cmd` en los comandos siguientes.

| Comando | Función |
| --- | --- |
| `npm ci` | Instala las versiones de frontend y backend fijadas en `package-lock.json`. |
| `npm run configurar:local` | Crea `.env` con secretos aleatorios si no existe. No sobrescribe ni completa un archivo existente. |
| `npm run db:preparar` | Crea la base principal, aplica migraciones, concede permisos y traslada las imágenes existentes a Ilustración. |
| `npm run db:remota` | Aplica migraciones a una base remota ya creada, con TLS y la conexión activa. Consulta [Datos compartidos](datos-compartidos.md) para seleccionar `.env.remoto`. |
| `npm run db:pruebas` | Prepara exclusivamente el esquema de `DB_TEST_NAME`, sin trasladar archivos reales. |
| `npm run admin:crear` | Crea el usuario de `.env`; conserva una cuenta existente. |
| `npm run proyectos:importar` | Importa una sola vez los cuatro proyectos antiguos, sin sobrescribir slugs existentes. |
| `npm run api` | API en modo observación, por defecto `127.0.0.1:3001`. |
| `npm run dev` | API y Vite juntos con `concurrently`; `Ctrl+C` detiene ambos. Requiere configuración completa y MySQL activo; para usar esa API, deja `API_PROXY_TARGET` vacío. |
| `npm run dev:web` | Solo Vite en 5173. `API_PROXY_TARGET` selecciona la API compartida; vacío usa `127.0.0.1:3001` y requiere iniciar Express aparte. |
| `npm run test:compartido` | Comprueba proxy, almacenamiento Supabase y transferencias con servicios simulados, sin BD ni credenciales externas. |
| `npm run test:api` | Pruebas de imágenes, validación, migración de archivos e integración de las dos galerías y proyectos con BD. |
| `npm run comprobar:navegador` | Comprueba la portada con Vite y la API seleccionada disponibles. |
| `npm run comprobar:admin` | Comprueba la gestión de Ilustración con API y Vite locales; necesita `ADMIN_*` y crea, modifica y borra su obra de prueba. |
| `npm run comprobar:admin:fotografia` | Mismo recorrido administrativo para Fotografía. |
| `npm run comprobar:proyectos` | Comprueba la gestión de proyectos con API y Vite locales; necesita `ADMIN_*` y crea, modifica y borra su proyecto de prueba. |
| `npm run comprobar:ilustracion` | Comprueba el carrusel de Ilustración con respuestas sintéticas en el navegador, sin escribir en la BD. |
| `npm run comprobar:galeria` | Comprueba el book y el visor de Fotografía con respuestas sintéticas en el navegador, sin escribir en la BD. |
| `npm run build` | Genera el frontend en `dist/`. |
| `npm start` | Inicia Express sin observación; en producción sirve también `dist/`. |

Para preparar el backend local desde cero, instala las dependencias y genera el `.env` completo. Si ya tienes el `.env` mínimo del modo compartido, conserva una copia con otro nombre ignorado, como `.env.compartido`, antes de sustituirlo; `configurar:local` necesita que `.env` no exista para generarlo. Si recuperas una instalación local anterior, conserva sus credenciales reales: generar otras no cambia las contraseñas existentes en MySQL ni en el panel.

Inicia MySQL, revisa las variables de conexión y deja `API_PROXY_TARGET` vacío. Ejecuta `db:preparar` y `admin:crear`; usa después `proyectos:importar` si quieres migrar los ejemplos originales. Ejecuta `npm run dev` y abre `/admin` desde Vite. Para trabajar en terminales distintas usa `npm run api` y `npm run dev:web`, sin mantener simultáneamente el arranque conjunto. Las credenciales iniciales están en `ADMIN_USUARIO` y `ADMIN_CONTRASENA` del archivo local; no se incluyen aquí ni se imprimen en los comandos. La preparación remota utiliza otro procedimiento y se describe en [Datos compartidos](datos-compartidos.md).

El error de Vite `ECONNREFUSED 127.0.0.1:3001` indica que Express no está escuchando en ese destino. Revisa el bloque `API` de la terminal: MySQL debe estar activo en XAMPP y los datos de conexión de `.env` deben ser correctos. El proxy no sustituye al proceso del backend.

### Configuración

El `.env` mínimo de la interfaz y la plantilla completa `.env.example` sirven para modos distintos. Vite solo necesita `API_PROXY_TARGET` para consultar la API compartida; las credenciales de esa API permanecen en el servidor que la ejecuta.

| Variables | Quién las utiliza | Uso |
| --- | --- | --- |
| `API_PROXY_TARGET` | Vite y preview | Origen de la API; por defecto API local. Un servidor compartido exige HTTPS y abre el panel en ese origen. No configura la conexión de Express ni sus scripts. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | API y scripts de BD | Conexión de la aplicación; por defecto base `portfolio_react`. |
| `DB_TEST_NAME` | Preparación y pruebas de integración | Base separada, por defecto `portfolio_react_pruebas`; no puede coincidir con la principal. |
| `DB_ADMIN_USER`, `DB_ADMIN_PASSWORD` | Preparación local de BD | Cuenta con permisos para crear esquema y conceder permisos; no la utiliza la API habitual. |
| `ADMIN_USUARIO`, `ADMIN_CONTRASENA` | Creación de administrador y comprobadores del panel | Creación inicial, no restablecimiento de contraseñas. Los comprobadores necesitan credenciales de una cuenta existente. |
| `SESSION_SECRET` | API y scripts que cargan su configuración | Firma de sesiones, mínimo 32 caracteres; generado por la configuración local. |
| `DB_SSL`, `DB_SSL_CA_FILE` | API y scripts de conexión remota | TLS verificado para la base remota (`DB_SSL=1`); CA adicional opcional. |
| `IMAGE_STORAGE`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET` | API y transferencia de imágenes | Proveedor `local` o `supabase`; URL, clave de servidor y nombre exacto del bucket privado. `SUPABASE_SERVICE_ROLE_KEY` se admite para configuraciones antiguas. |
| `STORAGE_ROOT` | Almacenamiento local de la API y sus scripts | Raíz alternativa de los tres directorios de imágenes; relativa al proyecto o absoluta. |
| `HOST`, `PORT` | API | Dirección de escucha de Express. |
| `APP_ORIGINS` | API | Lista separada por comas de los orígenes permitidos para escrituras. |
| `SERVER_ENV`, `NODE_ENV`, `TRUST_PROXY` | Ejecución de la API | Modo del servidor y confianza en un proxy inverso. Usa `SERVER_ENV=development` en `.env`; reserva `NODE_ENV=production` para el proceso de despliegue. |

`.env` y `server/storage/` están ignorados por Git; `.env.example` solo contiene la plantilla. Los secretos se leen desde Node, nunca mediante variables `VITE_*`. Cambiar la contraseña en `.env` no modifica una cuenta administrativa ya creada ni la contraseña de un usuario MySQL existente.

Con Supabase, define explícitamente `SUPABASE_STORAGE_BUCKET` con el nombre exacto del bucket existente. `render.yaml` y `.env.example` utilizan `PortfolioBootstrapReact`; si se omite la variable, el backend conserva el valor histórico `portfolio`. Cambiar el nombre en la configuración no traslada archivos entre buckets.

El modo del servidor se separa del de Vite: guardar `NODE_ENV=development` en el `.env` compartido haría que una compilación incluyera código de desarrollo de React. En producción, suministra al proceso de la API únicamente los secretos que necesita; las credenciales de preparación de BD y la contraseña inicial del administrador no tienen que permanecer en su entorno habitual.

## Rutas y flujo de acceso

| Método y ruta | Acceso y resultado |
| --- | --- |
| `GET /api/salud` | Comprueba la conexión de BD. |
| `GET /api/sobre-mi` | Perfil público, con la URL del retrato vacía cuando se oculta. |
| `GET /api/admin/sobre-mi` | Perfil completo con su revisión. Exige administrador. |
| `PUT /api/admin/sobre-mi` | Guarda el documento completo con sesión, CSRF y revisión vigente. Devuelve 409 si hay una edición más reciente. |
| `GET /api/ilustraciones` | Listado público de ilustraciones publicadas. |
| `GET /api/fotografias` | Listado público de fotografías publicadas. |
| `GET /api/imagenes/ilustraciones/:nombre` | Imagen de ilustración publicada; un borrador requiere administrador activo. |
| `GET /api/imagenes/fotografias/:nombre` | Imagen de fotografía con la misma protección de borradores. |
| `GET /api/imagenes/:nombre` | Alias de las imágenes de ilustraciones para conservar las URL anteriores, con la misma protección. |
| `GET /api/proyectos` | Listado público de proyectos publicados con sus tecnologías. |
| `GET /api/imagenes/proyectos/:nombre` | Portada subida de un proyecto; protege los borradores. |
| `GET /api/admin/sesion` | Estado de sesión y token CSRF; también antes del login. |
| `POST /api/admin/login` | Usuario y contraseña JSON, cookie y cabecera CSRF. |
| `POST /api/admin/logout` | Destruye sesión y cookie; exige CSRF. |
| `GET /api/admin/ilustraciones`, `GET /api/admin/fotografias` | Listado de todos los estados de la colección solicitada; exige administrador. |
| `POST /api/admin/ilustraciones`, `POST /api/admin/fotografias` | Crea desde multipart; exige administrador y CSRF. |
| `PUT /api/admin/ilustraciones/:id`, `PUT /api/admin/fotografias/:id` | Edita metadatos y, opcionalmente, sustituye imagen. |
| `DELETE /api/admin/ilustraciones/:id`, `DELETE /api/admin/fotografias/:id` | Borra registro e imagen de esa colección tras confirmar BD. |
| `GET /api/admin/proyectos` | Listado completo; exige administrador. |
| `POST /api/admin/proyectos` | Crea metadatos y portada subida o URL HTTPS externa. |
| `PUT /api/admin/proyectos/:id` | Edita los campos recibidos, tecnologías y portada opcional. |
| `DELETE /api/admin/proyectos/:id` | Borra proyecto, relaciones e imagen local tras confirmar BD. |

Los listados de los tres recursos admiten `pagina` y `limite`, con un máximo de 50 elementos por petición. El cliente obtiene primero la sesión y envía `X-CSRF-Token` en las operaciones de escritura. El servidor comprueba también el origen, vuelve a verificar que la cuenta siga activa y aplica autenticación y CSRF antes de procesar multipart. No se guardan credenciales de sesión en localStorage.

El proyecto exige título, slug único, categoría y una portada. Puede conservar su imagen actual, subir otra o sustituirla por una URL HTTPS; el backend valida la URL sin descargarla. Las tecnologías se envían como array JSON dentro de multipart y se relacionan mediante `proyecto_tecnologia`. Un slug ocupado responde `409` con `SLUG_DUPLICADO`. Las relaciones se cargan por página en una sola consulta adicional.

El contrato completo de datos, límites de texto y respuestas está en [Contrato de datos](contrato-datos.md).

## Imágenes y consistencia

Cada subida admite un archivo JPEG, PNG o WebP estático de hasta 8 MiB y 25 millones de píxeles. Sharp verifica el contenido real, aplica la orientación, reduce hasta 2400 × 2400 sin ampliar y genera WebP sin metadatos. Los nombres se generan con UUID; no se utiliza el nombre del cliente como ruta.

Los archivos se guardan fuera de los directorios públicos, en tres carpetas:

| Carpeta | Configuración |
| --- | --- |
| `server/storage/ilustraciones/` | `directorioImagenesIlustraciones` |
| `server/storage/fotografias/` | `directorioImagenesFotografias`, también accesible con el nombre anterior `directorioImagenes` |
| `server/storage/proyectos/` | `directorioImagenesProyectos` |

No se sirven con `express.static`: cada lectura consulta su recurso y estado en BD, usando tablas y rutas permitidas explícitamente. El alias antiguo de imágenes consulta exclusivamente ilustraciones. Un visitante no puede recuperar un borrador por la URL del archivo local. La API y estos archivos envían `Cache-Control: no-store`; publicar y retirar se comprueban en cada nueva petición.

Las portadas externas siguen alojadas en su proveedor: este controla su privacidad, disponibilidad y posibles límites. La API no las descarga, por lo que tampoco genera peticiones de servidor hacia las URL introducidas. Un borrador oculta los datos del proyecto en la API pública, pero no convierte en privada una imagen externa. La política de contenido del frontend permite imágenes HTTPS.

Editar y borrar bloquean la fila con `FOR UPDATE`. Un error conocido de BD provoca un intento de borrar la subida nueva. Los archivos anteriores se eliminan después del commit. MySQL y el disco no comparten una transacción: un cierre inesperado puede dejar archivos huérfanos. Si el resultado del commit es desconocido se conserva la imagen nueva y se responde `503`, evitando borrar un archivo que la BD pudiera estar referenciando. Los fallos de limpieza quedan registrados; todavía no hay un trabajo automático de reconciliación.

## Migraciones, copias y recuperación

`db:preparar` aplica los `.sql` de `server/migrations/` por orden y registra su nombre y huella en `migraciones`. Una migración aplicada no debe editarse: añade otro archivo para el siguiente cambio. El DDL de MySQL confirma implícitamente, por lo que no existe una reversión automática global. El ejecutor actual está pensado para sentencias SQL sencillas.

`001_fotografia_y_acceso.sql` crea la colección original, usuarios y sesiones. `002_gestion_proyectos.sql` añade proyectos, tecnologías, sus relaciones e `importaciones_datos`. `003_separar_ilustraciones_fotografias.sql` renombra la colección original a `ilustraciones` y crea una tabla `fotografias` vacía con el mismo esquema. Conserva identificadores, orden, estados y metadatos de las obras existentes. Puede reanudarse sin volver a trasladar ilustraciones ni tocar fotografías añadidas después. Las migraciones 001 y 002 permanecen intactas.

Después del cambio de esquema, `prepararAlmacenamientoGalerias` traslada solo los archivos referenciados por ilustraciones desde la carpeta histórica de fotografías. Verifica SHA256 antes de retirar la fuente, no sobrescribe destinos distintos y conserva también la fuente si una fotografía la referencia. Es reentrante y se ejecuta en `db:preparar` y al iniciar la API, antes de escuchar peticiones. `crearAplicacion` no migra archivos y `db:pruebas` tampoco modifica el almacenamiento real. Para aplicar el cambio en otra instalación, detén las escrituras y conserva una copia previa de BD y archivos. Preparar el esquema no importa los proyectos de ejemplo.

`proyectos:importar` lee exclusivamente la copia de `server/semillas/proyectos-iniciales.js`. Dentro de una transacción omite los slugs ya existentes e incorpora el resto, con sus tecnologías. Guarda el marcador `proyectos_iniciales_v1` en `importaciones_datos`; las siguientes ejecuciones no reintroducen ejemplos eliminados ni cambian ediciones del panel. No hay que modificar o borrar ese marcador para actualizar contenidos: deben editarse desde `/admin`.

Las copias deben incluir **BD y los tres directorios de imágenes del mismo estado**, además de conservar la configuración secreta por un medio privado. El volcado de BD incluye migraciones y marcadores de importación. Para obtener una copia coherente, detén las escrituras durante la captura o utiliza un procedimiento de instantáneas coordinadas. No basta con copiar el repositorio: los archivos subidos y `.env` no forman parte de Git. Las imágenes externas dependen de su proveedor y no se incluyen en estas copias.

Para recuperar, mantén detenidas las escrituras, restaura el volcado de BD y su directorio de imágenes correspondiente, configura la conexión y comprueba permisos. Si la versión de código necesita nuevas migraciones, aplícalas antes de reabrir el panel. Verifica después una imagen publicada, la privacidad de un borrador y el acceso administrativo. Practicar esta restauración es parte de preparar el despliegue.

Las pruebas de integración usan la base separada `DB_TEST_NAME` y archivos temporales; solo eliminan sus registros. Requieren configuración completa del backend y ejecutar antes `npm run db:pruebas`, también después de añadir migraciones. `test:api` incluye la integración de proyectos y sus pruebas unitarias de validación e inicia su propio servidor temporal. `test:compartido` usa servicios simulados y no necesita esas credenciales ni una BD.

Los comprobadores de navegador requieren la web activa y Chrome/Chromium instalado. Para los recorridos del panel, usa API y Vite locales con `API_PROXY_TARGET` vacío: leen el acceso desde `.env` sin mostrarlo y crean, publican y borran sus propios datos de prueba. Con API compartida, `/admin` redirige a otro origen; estos recorridos no forman parte de la comprobación del `.env` mínimo. Los scripts admiten `PORTFOLIO_URL`, `CHROME_PATH` y la opción `--capturas`.

## Producción y crecimiento

Después de compilar y preparar la BD, `npm start` con `NODE_ENV=production` sirve API, `/`, `/admin` y los recursos de `dist/`. La configuración exige que `APP_ORIGINS` contenga únicamente los orígenes HTTPS reales; la cookie Secure requiere acceso HTTPS. El despliegue debe terminar TLS en el servidor frontal o proxy y dirigir interfaz y `/api` al mismo origen.

Activa `TRUST_PROXY=1` solo cuando hay un proxy inverso de confianza delante de Node y el proceso no acepta conexiones directas de clientes. Si utilizas almacenamiento local, monta `server/storage/` o `STORAGE_ROOT` con sus tres subdirectorios sobre almacenamiento persistente: una nueva versión o reinicio del contenedor no debe eliminar sus archivos. Si el alojamiento no ofrece disco persistente, utiliza el bucket privado con `IMAGE_STORAGE=supabase`. `npm run preview` utiliza el proxy configurado pero no sustituye este servidor ni prepara el backend.

La separación por módulos permite ampliar el panel sin rehacer la portada. Para varias instancias, las sesiones MySQL ya pueden compartirse si utilizan la misma BD y secreto, pero faltan otras decisiones: los límites de peticiones actuales guardan contadores en memoria por instancia y deben usar un almacén compartido; las imágenes necesitan almacenamiento común o un servicio de objetos que mantenga el control de acceso de los borradores. También deben coordinarse migraciones, monitorización y copias. La capacidad debe medirse antes de ampliar réplicas, conexiones o límites.

La comprobación de dependencias del 31 de octubre de 2026 no detecta avisos en los paquetes de producción (`npm audit --omit=dev`). Quedan seis avisos moderados en la cadena de desarrollo de ESLint/minimatch; no se ha forzado un cambio mayor de herramientas para resolverlos.
