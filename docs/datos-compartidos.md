# Datos compartidos entre sobremesa y portátil

Git sincroniza el código. MySQL, las imágenes subidas y los secretos no forman parte del repositorio. Preparar otra base vacía en el portátil permite arrancar la API, pero no recupera el contenido del sobremesa.

La configuración permite conservar el desarrollo local y desplegar una única aplicación compartida:

```mermaid
flowchart LR
    Equipos["Sobremesa y portátil"] --> Web["React + Express en Render, HTTPS"]
    Vite["Vite local, solo para desarrollar la interfaz"] -->|"Proxy /api público"| Web
    Web --> BD["TiDB Cloud Starter, protocolo MySQL con TLS"]
    Web --> Imagenes["Supabase Storage, bucket privado"]
    Equipos -->|"/admin en el alojamiento"| Web
```

TiDB conserva los metadatos, las relaciones, los usuarios y las sesiones. Supabase se utiliza **solo para archivos**, no como sustituto de MySQL ni de la autenticación actual. Las imágenes mantienen sus URL `/api/imagenes/...`: Express comprueba si están publicadas o si hay administrador antes de descargarlas del bucket. La clave de Supabase permanece en Node.

## Usar el despliegue existente

El portfolio está disponible en [https://portfolio-jose.onrender.com](https://portfolio-jose.onrender.com) y su panel en [https://portfolio-jose.onrender.com/admin](https://portfolio-jose.onrender.com/admin). Para desarrollar la portada desde cualquiera de los dos equipos, sigue el [paso 5](#5-desarrollar-desde-cualquiera-de-los-equipos) o la preparación del [README](../README.md): basta un `.env` con `API_PROXY_TARGET` y arrancar Vite con `npm run dev:web`.

Las secciones 1 a 4 describen la preparación inicial y el traslado de una instalación local a un servidor nuevo. **No se repiten para trabajar con el despliegue existente ni después de un pull que solo cambie el frontend.** Una actualización futura del esquema del backend se aplica mediante sus migraciones; no requiere volver a importar los datos existentes.

Para activar **Sobre mí**, usa la versión del repositorio que contiene `server/migrations/006_perfil.sql`. Con una copia de seguridad de TiDB y el `.env.remoto` que permite preparar el esquema de esa base, ejecuta una vez desde la raíz del proyecto el siguiente comando.

```sh
node --env-file=.env.remoto server/scripts/preparar-base-remota.js
```

El comando aplica las migraciones pendientes. La `006` crea la tabla `perfil` vacía. Después despliega el código actualizado en Render y entra con la cuenta habitual en `/admin#sobre-mi`. Los dos ordenadores utilizarán el mismo perfil. No hace falta importar de nuevo los datos ni volver a crear la cuenta.

En PowerShell, si la política de ejecución bloquea `npm.ps1`, usa `npm.cmd` en los comandos de esta guía, por ejemplo `npm.cmd run dev:web`.

## Servicios y límites gratuitos

Condiciones consultadas el 23 de noviembre de 2026; revisar los enlaces antes de crear las cuentas:

| Servicio | Uso | Plan gratuito |
| --- | --- | --- |
| [Render](https://render.com/docs/free) | React compilado, API Express y panel en el mismo origen HTTPS. | Servicio web Free; se suspende tras 15 minutos sin tráfico y puede tardar aproximadamente un minuto en despertar. El disco es temporal. |
| [TiDB Cloud Starter](https://docs.pingcap.com/tidbcloud/select-cluster-tier/) | Base compatible con el protocolo MySQL, usando `mysql2`. | Primeras cinco instancias elegibles: 5 GiB de filas y 50 millones de RU al mes por instancia. El plan gratuito limita el servicio al agotar cuotas. Seleccionar compatibilidad MySQL. |
| [Supabase Free](https://supabase.com/pricing) | Almacenamiento privado de imágenes. | 1 GB de archivos y cuotas de transferencia. Los proyectos gratuitos pueden pausarse tras una semana de inactividad. |

Mantén los planes Free, sin activar ampliaciones de pago. Estas cuotas no equivalen a disponibilidad continua garantizada. El almacenamiento local de Render no sirve para conservar las imágenes entre despliegues; el backend compartido debe usar `IMAGE_STORAGE=supabase`.

## 1. Exportar el contenido del sobremesa

Este paso requiere la instalación de origen y su `.env` completo de backend, con la conexión a MySQL y `SESSION_SECRET`. El `.env` mínimo que solo contiene `API_PROXY_TARGET` no sirve para exportar. Conserva la configuración y los archivos de origen. Detén `npm run dev` o la API para impedir cambios mientras se copian los archivos; deja MySQL activo. Desde el sobremesa:

Comprueba que la instalación de origen esté actualizada hasta la migración `006`. Si le faltan migraciones, ejecuta primero `npm run db:preparar` con la configuración de esa base local.

```sh
npm run datos:exportar -- .tmp/traslado-portfolio
```

El manifiesto de versión 2 incluye también la tabla `perfil`. Del retrato y los iconos externos solo se conservan las URL. Se admiten manifiestos antiguos de versión 1 sin modificar el perfil del destino.

El directorio nuevo contiene un manifiesto y las imágenes referenciadas, con sus huellas SHA256. Incluye proyectos, tecnologías, relaciones, imágenes de detalle, ilustraciones, fotografías y marcadores de importación. No incluye usuarios, contraseñas, sesiones ni `.env`. La exportación no borra ni modifica los datos originales. Guarda esta copia por un medio privado: puede contener borradores y `.tmp/` está excluido de Git.

## 2. Crear la base y el bucket

Estas acciones requieren iniciar sesión en cuentas propias; el repositorio no puede crear esas cuentas ni obtener sus credenciales.

1. En TiDB crea una instancia **Starter, MySQL-compatible** gratuita. En su consola crea la base `portfolio_react` y guarda host, puerto, usuario y contraseña de conexión. Permite la conexión desde el sobremesa para migrar y desde Render para servir la aplicación.
2. En Supabase crea un proyecto Free y un bucket llamado `PortfolioBootstrapReact`, como indica `render.yaml`, con **Public desactivado**. Si ya existe un bucket con otro nombre, conserva ese bucket y configura su nombre exacto en `SUPABASE_STORAGE_BUCKET`, tanto en los comandos de preparación como en Render. No hace falta renombrar ni duplicar un bucket existente. La API comprueba que sea privado. No crees políticas de acceso público. En Settings > API Keys obtén la URL del proyecto y una clave de servidor `sb_secret_...`; nunca uses esa clave en variables `VITE_*`. Se siguen admitiendo claves antiguas `service_role` mediante `SUPABASE_SERVICE_ROLE_KEY`, pero las configuraciones nuevas utilizan [secret keys](https://supabase.com/docs/guides/getting-started/api-keys).
3. Copia el `.env` **completo del backend de origen** a `.env.remoto` mediante el explorador o tu editor. Ambos están ignorados por Git. Una copia del `.env` mínimo del frontend no contiene los secretos ni las credenciales necesarios. Ajusta únicamente la copia para el destino:

```dotenv
DB_HOST=host-de-tidb
DB_PORT=4000
DB_NAME=portfolio_react
DB_USER=usuario-de-migracion
DB_PASSWORD=contraseña-del-destino
DB_SSL=1
IMAGE_STORAGE=supabase
SUPABASE_URL=https://identificador.supabase.co
SUPABASE_SECRET_KEY=sb_secret_clave-privada
SUPABASE_STORAGE_BUCKET=PortfolioBootstrapReact
```

Conserva en esa copia los secretos generados y los demás campos necesarios de `.env`, incluidos `SESSION_SECRET`, `ADMIN_USUARIO` y `ADMIN_CONTRASENA`. Define en `.env.remoto` todos los valores de la conexión y del almacenamiento de destino: los comandos con `node --env-file=.env.remoto` también cargan el `.env` de la raíz mediante `dotenv` para las variables que falten, por lo que una copia incompleta puede mezclar configuraciones. No la subas al repositorio ni pegues sus valores en conversaciones. Si el proveedor requiere una CA adicional, configura `DB_SSL_CA_FILE`; no se desactiva la comprobación de certificados.

## 3. Preparar e importar el destino

Desde el sobremesa, con la API de destino todavía detenida:

```sh
node --env-file=.env.remoto server/scripts/preparar-base-remota.js
node --env-file=.env.remoto server/scripts/transferir-datos.js importar .tmp/traslado-portfolio
node --env-file=.env.remoto server/scripts/crear-admin.js
```

La preparación remota aplica las mismas migraciones versionadas sobre una base ya creada. No ejecuta `CREATE USER` ni los permisos `@localhost` de XAMPP. La cuenta que prepara el esquema necesita permisos DDL. Para la aplicación habitual utiliza una cuenta con `SELECT`, `INSERT`, `UPDATE` y `DELETE` sobre esa base.

En TiDB también comprueba `tidb_enable_check_constraint`: si está desactivado intenta habilitarlo para conservar las restricciones `CHECK` de las migraciones. Este ajuste afecta a la instancia de TiDB. Si la cuenta de migración no tiene permiso, se detiene antes de aplicar el esquema; habilítalo desde su consola con la cuenta administrativa y repite la preparación.

La importación exige tablas de contenido vacías y verifica los archivos antes de escribir. Sube las imágenes al bucket y conserva los identificadores y relaciones al insertar los datos en una transacción. Nunca vacía una base ni sobrescribe una imagen diferente. Si una subida se interrumpe, los archivos completos iguales pueden reutilizarse al reintentar; se conservan los originales del sobremesa. Si el resultado de un commit no puede confirmarse, revisa el destino antes de repetir: una importación aplicada se detectará como destino ocupado.

El importador mantiene los archivos validados en memoria. Está pensado para el volumen actual del portfolio; una colección mucho mayor necesitaría una transferencia por lotes.

El administrador se crea con `ADMIN_USUARIO` y `ADMIN_CONTRASENA` de `.env.remoto`; no se han copiado las cuentas locales. Crear una cuenta que ya existe conserva su contraseña.

## 4. Desplegar la aplicación

El archivo [`render.yaml`](../render.yaml) declara un servicio web Free sin disco persistente y con las opciones de Node, TLS de BD y Supabase. Puedes usarlo como Blueprint o copiar sus valores al crear un Web Service desde el repositorio:

- Build: `npm ci --include=dev && npm run build`.
- Start: `npm start`.
- Variables de ejecución: las del Blueprint; `APP_ORIGINS` debe ser el origen HTTPS **real** que Render asigne al servicio, sin barra final.
- `HOST=0.0.0.0`, `NODE_ENV=production` y `TRUST_PROXY=1`. Render proporciona `PORT`.
- `DB_*` deben corresponder al destino; `DB_SSL=1` y `IMAGE_STORAGE=supabase`.
- `SUPABASE_STORAGE_BUCKET` debe coincidir exactamente con el bucket que contiene las imágenes. El Blueprint y los ejemplos usan `PortfolioBootstrapReact`; adapta la variable si tu bucket tiene otro nombre.
- `SESSION_SECRET` debe ser estable entre despliegues. El Blueprint genera uno; no hace falta que coincida con el local.
- No configures las credenciales de migración ni la contraseña inicial del administrador en el servicio habitual; solo la conexión de aplicación y los secretos que necesita la API.

Primero importa los datos y crea el administrador desde el sobremesa: Render Free no ofrece una consola para ejecutar estos comandos. Comprueba después `/api/salud`, una imagen publicada, el acceso a `/admin` y que una imagen en borrador responda 404 sin sesión. La conectividad real con TiDB y Supabase solo queda validada al ejecutar estos pasos con tus cuentas.

## 5. Desarrollar desde cualquiera de los equipos

Para visitar y administrar el portfolio, abre directamente su URL HTTPS. Para desarrollar la portada con los mismos datos, crea en la raíz del repositorio un `.env` local en **cada equipo** con esta única variable:

```dotenv
API_PROXY_TARGET=https://portfolio-jose.onrender.com
```

Instala las dependencias con `npm ci` en la primera preparación y cuando cambie `package-lock.json`. Para arrancar:

```sh
npm run dev:web
```

Abre `http://127.0.0.1:5173`. Este flujo no necesita XAMPP, Express local ni las credenciales de TiDB o Supabase en ninguno de los equipos. Esas credenciales permanecen en Render. Vite dirige las consultas y las imágenes al backend compartido. Al visitar `/admin` redirige al administrador alojado, donde las cookies Secure y la protección CSRF utilizan el origen HTTPS correcto. Accede con la cuenta ya creada en ese servidor. No se modifican esas protecciones para aceptar un login remoto desde HTTP local.

Las subidas, ediciones y borrados desde el panel afectan al contenido real compartido. Una imagen se sube una sola vez; al publicarla y recargar la portada aparece en ambos equipos y en la web. Los cambios de código se ven primero en Vite y llegan al otro ordenador mediante Git; para verlos en la URL pública hay que desplegar la versión correspondiente. Reinicia Vite después de cambiar `.env`.

En este modo utiliza `dev:web`: `npm run dev` también intenta iniciar la API local y necesita la configuración completa de backend. `.env.example` es la plantilla de ese backend, por eso contiene más variables que el `.env` mínimo. `npm run configurar:local` no sobrescribe ni completa un `.env` que ya exista.

`API_PROXY_TARGET` configura Vite y su previsualización; no se incrusta en el React compilado. En el servidor publicado Express sirve web y API juntas. `npm run preview` utiliza el proxy configurado, pero no inicia una API.

Para desarrollar cambios del backend o del propio panel antes de publicarlos, sigue la preparación local del [README](../README.md): necesitas un `.env` completo, una base y archivos de prueba locales, `API_PROXY_TARGET` vacío y `npm run dev` con MySQL. La redirección al panel alojado permite gestionar contenido, pero no probar los cambios locales del código del panel.

## Comprobaciones del código

```sh
npm run test:compartido
npm run lint
npm run build
```

Las pruebas compartidas utilizan servidores y almacenes simulados, archivos temporales y Vite real. No requieren credenciales de servicios externos ni realizan una importación sobre tu base habitual.

Para la integración del backend, con el `.env` completo y MySQL local activo, prepara la base separada de pruebas:

```sh
npm run db:pruebas
npm run test:api
```

El `.env` mínimo del frontend no sirve para esta integración. Ninguna prueba local sustituye a comprobar un despliegue real con sus credenciales.
