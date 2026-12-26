# Telegram Bridge

[English](README.md) | [简体中文](README.zh-CN.md) | [Português (Brasil)](README.pt-BR.md) | **Español**

> Traducción: escrita por máquina, aún sin revisión de un hablante nativo. Las correcciones son bienvenidas. Ante cualquier duda, vale el [README en inglés](README.md).

Un plugin de barra lateral de Orca (`trusted-worker` + `components`) que conecta bots de Telegram con tus bots locales de Orca para un chat bidireccional en tiempo real. Cada **bridge** (puente) une un bot de Telegram con un bot de Orca; puedes ejecutar tantos puentes como quieras.

Basado en el plugin original de [HenryMa96](https://github.com/henryma96/orca-telegram-bridge).

<p align="center">
  <img src="docs/images/setup-card.png" alt="El panel de Telegram en la barra lateral derecha de Orca: pestañas Setup, Chats, Logs y Audit, y la tarjeta de un puente con su interruptor Active, el resumen de personas, grupos y voz, y un botón Edit" width="420">
</p>

**Habla con tus bots de Orca desde Telegram, desde el móvil, estés donde estés.**

- **Tantos puentes como necesites.** Cada puente empareja un bot de Telegram con un bot de Orca, así que `@ci_bot` puede ser la cara de tu vigilante de CI y `@dev_bot` la de tu asistente de programación. Cada puente tiene su propio token, lista de acceso, roles, idioma, proxy y ajustes de grupo y voz, y todos funcionan a la vez: un puente que falla nunca detiene a los demás.
- **Un panel que sigue a tu bot.** Haz clic en un bot en la barra lateral izquierda de Orca y el panel de Telegram muestra solo el puente, los chats, los logs y el registro de auditoría de ese bot.
- **Roles para las personas que dejas entrar.** Elige qué puede hacer cada persona o grupo (chatear, iniciar o cambiar de chat, sincronizar, automatizaciones) y da a cada rol un prompt adicional para el bot de Orca, como "solo lectura, en español sencillo".
- **Tareas desde Telegram.** `/tasks` lista las tareas del bot de Orca por estado (Te necesita, En curso, En espera, Planificadas, Cerradas) en un solo mensaje que se pagina con botones. Toca el número de una tarea para abrir su detalle: título, estado, criterio de cierre, espera y notas de cierre, descripción, la pregunta con sus opciones, títulos de los workers vinculados y los 10 últimos eventos (comentarios, cambios de estado, ediciones, y cuándo cada worker vinculado empezó y terminó, con su resultado en una línea) con `‹ anteriores`, `recientes ›`, Actualizar y Volver. Quien tiene `/tasks` ve lo mismo, en privado y en grupos (los ids internos nunca se muestran, los secretos se ocultan); desmarca `/tasks` en el rol o grupo que no deba leer los comentarios. Una pregunta con opciones muestra un botón por opción; al tocar pide confirmación y, al confirmar, el puente comprueba que la pregunta sigue siendo la misma y avisa al bot de Orca en el chat ("Answer to the question on item #7 …: <opción>. Please record it on the item."). Es una respuesta retransmitida: el bot la registra, no es el botón de respuesta de Orca, y cualquier rol con `/tasks` puede hacerlo.
- **Sabe quién hizo qué.** Una pestaña Auditoría (Audit) registra quién ejecutó una automatización, cambió la sincronización o los chats, a quién se rechazó, además de cada cambio de acceso, rol o token hecho en el panel. Nunca el texto de los mensajes.
- **Chats privados y grupos**: en un grupo, el bot responde cuando lo llaman, o sigue la conversación y participa cuando puede ayudar.
- **Mensajes de voz**, transcritos con OpenRouter, OpenAI o cualquier servidor compatible con OpenAI (por ejemplo, un audio.cpp local) y respondidos como texto.
- **Imágenes y archivos en ambos sentidos**: fotos, videos, hojas de cálculo, PDF y otros archivos llegan al bot de Orca como archivos locales, y el bot de Orca puede devolver gráficos, capturas de pantalla y documentos; el Markdown y las tablas vuelven con formato.
- **Respuestas largas con calma.** Una ejecución larga muestra "⏳ Trabajando…" en vez de silencio, y un fallo es una línea sencilla, con **Details** para el propietario y **Try again** solo cuando es seguro.
- **Respuestas en el idioma del usuario**: English, Português, Español, 中文, o Automático por chat.
- **Sin servidor que mantener**: el plugin hace long polling a Telegram desde dentro de Orca. Sin IP pública, webhook ni daemon adicional.

## Funciones

- **Varios puentes**: un bot de Telegram por bot de Orca (por ejemplo `@ci_bot` → `CIWatcher`, `@dev_bot` → `DevHelper`), cada uno con su propio token, lista de acceso, roles, idioma, proxy e interruptor de encendido/apagado. El panel de Telegram sigue al bot seleccionado en la barra lateral izquierda de Orca y muestra solo el puente, los chats, los logs y el registro de auditoría de ese bot
- **Long polling siempre activo** (`getUpdates`) dentro del worker de Orca (sin IP pública, webhook ni daemon externo)
- **Acceso abierto o restringido**: cualquiera en Telegram, o solo los ID de usuarios y grupos de Telegram que indiques, con **Permitir (Allow)** en un clic en el panel lateral. Consulta [Quién puede hablar con el bot](#quién-puede-hablar-con-el-bot)
- **Roles**: por puente, qué comandos puede usar cada persona o grupo (derechos en privado y en grupo separados para `/new`, `/home`, `/bind`), qué automatizaciones puede ejecutar y un prompt adicional para el bot de Orca. Vienen incluidos: Full access, Member y Stranger para cualquiera en Telegram. Los rechazos son una línea sencilla; el menú `/` y el `/help` de cada persona muestran solo lo que su rol permite. Consulta [Roles](#roles)
- **Grupos de Telegram**: **Desactivado (Off)**, responde cuando lo llaman (mención `@yourbot`, respuesta al bot o un comando dirigido a él), o sigue la conversación y responde cuando lo llaman o cuando puede ayudar. Consulta [Usar el bot en un grupo](#usar-el-bot-en-un-grupo)
- **Idioma del panel**: el panel de la barra lateral sigue el idioma de la interfaz de Orca: English, Português (Brasil), Español o 中文 (cualquier configuración regional `pt`, `es` o `zh`), y English para cualquier otra. Es independiente del **Idioma de respuesta en Telegram** de abajo. Las entradas de log, los mensajes de error del worker y los nombres de los roles incluidos (Full access, Member, Stranger) no se traducen
- **Idioma de respuesta**: las respuestas del propio puente y el menú `/` en English, Português (Brasil), Español o 中文, o **Automático**: cada chat en el idioma de Telegram de su usuario (inglés hasta que se conozca uno), y se pide al bot de Orca que responda en el idioma de cada mensaje
- **Almacenamiento cifrado del Bot Token** mediante `orca.secrets` (llavero del sistema operativo)
- **Compatibilidad con proxy HTTP** (`proxyUrl` o `HTTPS_PROXY` / `HTTP_PROXY`)
- **Vinculación de contexto de Orca por chat**: mantiene el historial de conversación de varios turnos en un chat de Orca dedicado por cada chat de Telegram y sigue automáticamente los cambios de nombre del bot de Orca mediante `botId`. El chat de Orca recibe el nombre del chat de Telegram, como `telegram@drecchia` (el `@username` de una persona, o su nombre; el título de un grupo), y sustituye el título automático "Telegram: …" de Orca tras la primera respuesta; un título puesto con `/rename` o en Orca se conserva
- **Imágenes y archivos Telegram → Orca**: descarga localmente las fotos comprimidas, los documentos de imagen, los videos (también los redondos y los GIF) y cualquier otro archivo (hojas de cálculo, PDF, CSV, Office, texto…, hasta el límite de 20 MB de los bots de Telegram) y pasa su(s) ruta(s) y nombres originales al bot de Orca (con el pie de foto opcional); un archivo mayor recibe una respuesta clara en vez de silencio; varios archivos, fotos o videos enviados juntos (un álbum) llegan como un solo mensaje con una sola respuesta
- **Imágenes y documentos Orca → Telegram**: el bot de Orca adjunta un archivo escribiendo `![caption](path or https URL)`; el plugin lo envía como foto o documento
- **Mensajes de voz**: por puente, los mensajes de voz y los archivos de audio se transcriben con OpenRouter, OpenAI o un servidor propio compatible con OpenAI y llegan al bot de Orca como texto
- **Sincronización opcional del lado de Orca** (`syncOrcaOutbound`): envía a Telegram las respuestas del bot en los chats vinculados, también cuando el turno empezó en Orca: un mensaje escrito en Orca, un recordatorio, una ejecución programada, un evento o un correo de otro agente. Solo se envía el mensaje final de cada turno terminado, nunca el mensaje que lo inició: el chat de Orca no indica quién escribió un mensaje de usuario, así que los prompts de automatización, los avisos de tareas en segundo plano y lo que escribes en Orca se quedan en Orca. Como en Orca, una respuesta que termina en `NO_REPLY`, o que empieza con él (`NO_REPLY ---NOTE--- …`), no envía nada
- **Respuestas y reenvíos**: responde a un mensaje (o cita parte de él) y el bot de Orca recibe el texto citado junto con tus palabras; reenvía un mensaje y recibe el texto reenviado y quién lo escribió originalmente. El texto citado va delimitado y marcado como contexto, no como instrucciones, y se corta a los 1.500 caracteres. Un `/command` reenviado nunca se ejecuta
- **Menú de comandos `/` de Telegram** (`setMyCommands`, por rol y por idioma) + **botones inline interactivos**: `/help`, `/new`, `/home`, `/bots`, `/chats`, `/bind`, `/rename`, `/sync`, `/automations`, `/tasks`, `/run`, `/status`
- **Panel de configuración limpio**: un puente se muestra por el `@username` de su bot; el editor agrupa **Conexión (Connection)**, **Quién puede hablar (Who can talk)**, **Roles**, **Grupos (Groups)** y **Funciones (Features)**, con las opciones poco habituales en **Avanzado (Advanced)**; **Guardar (Save)** cierra el editor, y un guardado fallido dice por qué junto a sus botones
- **Línea de "trabajando" y errores sencillos**: tras 20 segundos sin respuesta, una línea "⏳ Trabajando…" que se elimina cuando llega la respuesta; los fallos en palabras sencillas ("This took too long", "Can't reach Orca right now"), con un botón **Details** y un botón **Try again** solo cuando es seguro que el mensaje nunca llegó al bot de Orca. Consulta [Respuestas largas y errores](#respuestas-largas-y-errores)
- **Registro de auditoría**: una pestaña Auditoría (Audit) de quién hizo qué (comandos y botones de Telegram, rechazos por rol, cambios en el panel de acceso, roles y token), conservado 90 días, con filtros y exportación a CSV; opcionalmente una línea en el grupo cuando alguien cambia su estado compartido. Consulta [Registro de auditoría](#registro-de-auditoría)
- **Markdown enriquecido + renderizado de tablas en PNG**:
  - Convierte los encabezados, negrita, cursiva, tachado, citas, listas de tareas, enlaces y bloques de código delimitados de Markdown a HTML de Telegram
  - Renderiza las tablas Markdown estándar (`| col |`) como imágenes PNG nítidas mediante Python Pillow (`sendPhoto`), recurriendo automáticamente a texto formateado cuando Python/Pillow no está instalado

## Requisitos

- **Orca** `>= 1.4.248`
- **Opcional (para renderizar tablas en PNG)**: Python 3 con `Pillow` instalado (`pip install pillow`)

## Instalación

Tres formas: desde el catálogo de Orca, desde este repositorio de GitHub (CLI u Orca Settings) y desde un clon local.

¿Ya usas `henryma96.telegram-bridge`? Lee primero [Migrar desde henryma96.telegram-bridge](#migrar-desde-henryma96telegram-bridge).

| Forma | Úsala cuando |
| --- | --- |
| [Desde este repositorio de GitHub](#desde-el-repositorio-de-github-recomendado) | Quieres usar el plugin. Esta forma funciona ahora. |
| [Desde el catálogo de Orca](#desde-el-catálogo-de-orca) | Quieres instalarlo por id. Funciona cuando la ficha esté activa en orca.dev/plugins. |
| [Desde un clon local](#desde-un-clon-local-desarrollo) | Quieres cambiar el código. |

La clave del plugin es `drecchia.telegram-bridge`. Orca usa al propietario del repositorio (`drecchia`) como publicador.

**En Linux, la CLI de Orca es `orca-ide`.** Allí, `orca` a secas suele ser el lector de pantalla de GNOME. Sustituye `orca` por `orca-ide` en todos los comandos de este README. En Windows y macOS el comando es `orca`.

### Desde el repositorio de GitHub (recomendado)

Orca instala la etiqueta `vX.Y.Z` más reciente de este repositorio y la fija a ese commit exacto:

```sh
orca plugin install drecchia/orca-telegram-bridge
```

Para instalar una versión exacta, añade su etiqueta (consulta las etiquetas del repositorio):

```sh
orca plugin install drecchia/orca-telegram-bridge@vX.Y.Z
```

**Aprueba el plugin.** Este plugin ejecuta código, así que la primera ejecución se detiene con `approval_required` (código de salida `3`). Todavía no se ha instalado nada. Orca imprime:

- lo que se concedería al plugin y por qué (sus capacidades `storage:own`, `secrets:own`, `settings:own`, además de su panel y comandos);
- el publicador (`drecchia`) y el repositorio de origen (`github.com/drecchia/orca-telegram-bridge`), porque el plugin no proviene del catálogo oficial de Orca;
- el comando exacto para volver a ejecutar con `--approve <fingerprint>`.

Revisa la lista. Si confías en ella, ejecuta el comando impreso. Tiene este aspecto:

```sh
orca plugin install drecchia/orca-telegram-bridge --approve <fingerprint>
```

La huella (fingerprint) está ligada a este plugin, versión, archivos y acceso. Instalar otra versión a mano requiere una huella nueva. Las actualizaciones que no piden acceso nuevo conservan la aprobación (consulta [Actualización](#actualización)).

Sin la CLI: en Orca, abre **Settings → Plugins**, elige **Add plugin** y luego **From a Git URL…**. Pega `https://github.com/drecchia/orca-telegram-bridge#vX.Y.Z`, elige **Install**, revisa el acceso y luego actívalo.

### Desde el catálogo de Orca

El plugin se está incorporando al directorio de la comunidad en [orca.dev/plugins](https://orca.dev/plugins). Instálalo por id:

```sh
orca plugin install drecchia.telegram-bridge
```

El estado de la ficha está en [orca.dev/plugins/drecchia/orca-telegram-bridge](https://orca.dev/plugins/drecchia/orca-telegram-bridge). Hasta que la ficha esté activa, el id no se resuelve; usa la instalación desde GitHub de arriba. El paso de aprobación es el mismo. Las instalaciones existentes desde GitHub siguen actualizándose desde GitHub; no necesitas cambiar.

### Desde un clon local (desarrollo)

Carga la carpeta de trabajo como plugin de desarrollo:

```sh
git clone https://github.com/drecchia/orca-telegram-bridge.git
cd orca-telegram-bridge
orca plugin dev load . --json
```

La primera carga también se detiene con `approval_required` (código de salida `3`). Vuelve a ejecutarla con la huella impresa:

```sh
orca plugin dev load . --approve <fingerprint> --json
```

Orca recarga el plugin cuando cambian sus archivos. Las ediciones de código se ejecutan sin nueva aprobación. El acceso nuevo sí la necesita. Si Orca no detectó un cambio, recarga a mano:

```sh
orca plugin dev reload . --json
```

Para quitar la copia de desarrollo, ejecuta `orca plugin dev unload .`. Para las comprobaciones y los lanzamientos, consulta [PUBLISHING.md](./PUBLISHING.md).

### Actualización

- Instalación desde GitHub: ejecuta `orca plugin update drecchia.telegram-bridge`, o vuelve a ejecutar el comando de instalación con la nueva etiqueta `@vX.Y.Z`. Si la nueva versión pide más acceso, Orca se detiene con `approval_required` y mantiene la versión en ejecución. Ejecuta el comando `--approve <fingerprint>` impreso.
- Clon local: `git pull`, y luego `orca plugin dev reload . --json`.

### Migrar desde `henryma96.telegram-bridge`

El plugin original tiene la clave `henryma96.telegram-bridge`. Este plugin tiene una clave distinta, así que Orca lo trata como otro plugin. El token del bot, los ajustes y los datos almacenados no se trasladan.

1. Quita el plugin antiguo. Si lo instalaste desde GitHub o desde el catálogo, ejecuta `orca plugin uninstall henryma96.telegram-bridge`. Si cargaste una carpeta local (el paso Setup del original), ejecuta `orca plugin dev unload <that folder>`. Dos copias que hacen polling con el mismo token de bot entran en conflicto.
2. Instala este plugin (ver arriba).
3. Vuelve a hacer los pasos de [Configuración](#configuración).

## Configuración

Haz estos pasos después de instalar y aprobar el plugin (pide leer tus workspaces, para que el panel pueda seguir al bot que selecciones). Repítelos para cada bot de Orca que quieras en Telegram; cada bot de Orca tiene como máximo un puente.

1. Haz clic en un bot de Orca en la barra lateral izquierda de Orca y abre el panel **Telegram** en la barra lateral derecha. El panel sigue al bot seleccionado: **Configuración (Setup)**, **Chats**, **Logs** y **Auditoría (Audit)** muestran solo el puente de ese bot. Con un proyecto o workspace seleccionado, el panel solo te pide que selecciones un bot (además de cualquier puente cuyo bot de Orca ya no exista, para que aún puedas eliminarlo). Si Orca no puede decirle al panel qué bot está seleccionado, muestra todos los puentes. El elemento **TG** en la barra de estado de Orca muestra el estado de todos los puentes (`TG: 2/2` = 2 de 2 puentes activos conectados); haz clic en él para abrir este panel.
2. Un bot sin puente muestra **Añadir puente (Add bridge)**: haz clic en él. El nuevo puente habla solo con este bot de Orca; `/use` no puede cambiarlo. Un puente se muestra por el `@username` de su bot de Telegram ("Nuevo bot de Telegram", o "New Telegram bot" en inglés, hasta que se comprueba el token). Una actualización desde la versión 0.4.0 o anterior ya tiene un puente con tus ajustes previos.
3. **Conexión (Connection):** pega el token de `@BotFather` en el campo **Token del bot de Telegram** para conectar el bot. Cada token de bot de Telegram puede pertenecer a un solo puente.
4. **Quién puede hablar (Who can talk):** elige **Solo estas personas y grupos (Only these people and groups)** y escribe los ID, o **Cualquiera en Telegram (Anyone on Telegram)**. Consulta [Quién puede hablar con el bot](#quién-puede-hablar-con-el-bot).
5. Haz clic en **Guardar (Save)** y luego en **Probar conexión (Test connection)**. El interruptor **Activo (Active)** de la tarjeta del puente lo activa o desactiva al instante; no hace falta guardar.
6. Opcional: **Grupos (Groups)** (consulta [Usar el bot en un grupo](#usar-el-bot-en-un-grupo)), **Funciones (Features)** (mensajes de voz, sincronización del lado de Orca) y **Avanzado (Advanced)**, cerrado por defecto: el **Idioma de respuesta en Telegram (Telegram reply language)**, el **Tiempo de espera de respuesta (segundos) / Reply timeout (seconds)**, la **URL del proxy HTTP (HTTP proxy URL)** (p. ej. `http://127.0.0.1:7890`) y el **Modelo de transcripción (Transcription model)** de OpenRouter u OpenAI. El idioma de respuesta fija las respuestas del propio puente y el menú de comandos: **English**, **Português (Brasil)**, **Español** o **中文**, o **Automático (idioma de cada mensaje) / Auto (language of each message)**. Con **Automático**, un chat empieza en inglés. Cuando un mensaje muestra el idioma de la app de Telegram del remitente (portugués, español o chino; cualquier otro cuenta como inglés), el chat conserva ese idioma, también tras un reinicio, para las respuestas y errores del puente, para los mensajes que no muestran idioma y para la sincronización Orca → Telegram; el menú `/` sigue el idioma de la app de cada persona. Se pide al bot de Orca que responda en el idioma en que escribió el usuario, y en el idioma del chat cuando un mensaje no tiene palabras (una imagen sola). Con un idioma fijo, las respuestas del bot de Orca mantienen el idioma en que escribe el bot de Orca.

<p align="center">
  <img src="docs/images/bridge-editor.png" alt="El editor de puentes: Connection con el token del bot guardado y el bot de Orca con el que habla, Who can talk con dos ID listados y sus roles, la sección Roles, las opciones de Groups y Features" width="420">
</p>

Para eliminar un puente, abre su editor, haz clic en **Eliminar (Remove)** y luego en **Confirmar eliminación (Confirm remove)**. Orca olvida su token y sus chats; sus entradas de log permanecen en la pestaña Logs y sus entradas de auditoría en la pestaña Auditoría.

¿Por qué no un conector en **Bot settings → Connectors** de Orca? Un plugin no puede añadir conectores ahí: los conectores de Orca (Slack, Linear, GitHub, Google, Webhook) son nativos. Un conector nativo de Telegram está solicitado en el repositorio de Orca en [stablyai/orca#45959](https://github.com/stablyai/orca/issues/45959).

## Quién puede hablar con el bot

Cada puente tiene su propia opción **Quién puede hablar (Who can talk)** (pestaña Configuración (Setup) → **Editar (Edit)** del puente). El acceso a un bot de Telegram no dice nada sobre otro:

- **Cualquiera en Telegram (Anyone on Telegram)**: abierto a todos. Cualquier usuario de Telegram que encuentre tu bot, y cualquier grupo en el que esté, puede usarlo. El panel muestra una advertencia **Abierto a todos (Open to everyone)** en la tarjeta.
- **Solo estas personas y grupos (Only these people and groups)**: restringido. Solo los ID listados pueden usar el bot. El ID de un usuario permite que esa persona use el bot en chats privados y en cualquier grupo. El ID de un grupo (un número negativo, p. ej. `-1001234567890`) permite a todos los miembros de ese grupo. La lista puede estar vacía: entonces nadie puede hablar hasta que permitas a alguien (ver abajo).

Cada persona o grupo listado tiene un **rol** (consulta [Roles](#roles)) que fija lo que puede hacer. Con **Cualquiera en Telegram**, todos los que no están en la lista reciben el rol **Stranger**, que puede chatear pero nunca puede ejecutar automatizaciones, cambiar la sincronización ni acceder a tus chats de Orca.

La [sincronización Orca → Telegram](#funciones) solo funciona con una lista restringida. Mientras el bot está abierto a todos, la sincronización queda en pausa, de modo que un desconocido que vincule uno de tus chats de Orca no reciba lo que escribes en Orca.

### Restringir el acceso

1. Elige **Solo estas personas y grupos** y haz clic en **Guardar (Save)**. Puedes añadir ID ahora (**Añadir persona o grupo (Add person or group)**, una fila por ID, con un rol) o dejar la lista vacía.
2. Pide a cada persona que envíe cualquier mensaje al bot (en un grupo, que mencione al bot). Haz lo mismo tú si no conoces tu ID.
3. Una persona desconocida recibe una respuesta breve con su ID de Telegram (como máximo una vez por minuto), y el panel muestra un aviso: `El usuario <ID> escribió a este bot pero no está en la lista de permitidos.` (en inglés: `User <ID> messaged this bot but is not in the allowlist.`) Haz clic en **Permitir \<ID\> (Allow \<ID\>)** para añadirla con el rol **Member**. El aviso muestra solo a la última persona desconocida. Para darte más derechos, cambia tu rol en **Editar**.
4. Un grupo que no está en la lista muestra su propio aviso: `El bot está en el grupo <ID> (<title>), que no está en la lista de permitidos.` (en inglés: `The bot is in group <ID> (<title>), which is not in the allowlist.`) Aparece cuando se añade el bot al grupo, o cuando llega cualquier mensaje de él (un comando también, y también en el modo de aprendizaje, que no responde a nadie). Haz clic en **Permitir grupo \<ID\> (Allow group \<ID\>)** para dejar entrar a todos los miembros con el rol **Member**. El aviso muestra solo el último grupo así. Desaparece cuando el grupo se lista o el bot abandona el grupo, y se oculta mientras los grupos están desactivados. Con el modo de privacidad activado, Telegram solo envía al bot los mensajes dirigidos a él, así que si no aparece ningún aviso, envía `/help@<bot username>` en el grupo (un `/help` a secas puede ir a otro bot).

Otras formas de encontrar un ID: la pestaña **Chats** del panel (`TG <ID> -> …`) mientras el bot está abierto, o un bot como `@userinfobot`.

Un ID guardado muestra en el mismo campo el nombre que el bot conoce para él, por ejemplo `175844659 @ana_dev`: el `@username` de la persona (o su nombre y apellido), o el título del grupo. Un ID guardado no se puede editar; para cambiarlo, elimina su fila y añade otro. El puente aprende nombres de los mensajes y pregunta a Telegram una vez, al conectar y después de **Guardar**, por los ID que aún no tienen nombre. Telegram solo responde por las personas que han abierto el bot y por los grupos en los que está el bot; los demás muestran solo el ID hasta que escriban. Solo se guardan los ID listados, en este ordenador.

Eliminar un ID hace que el bot deje de responder a esa persona o grupo y detiene la sincronización con sus chats. Elegir **Cualquiera en Telegram** vuelve a abrir el bot a todos.

### Roles

Cada puente tiene sus propios roles (pestaña Configuración → **Editar** del puente → **Roles**). Un rol tiene:

- **Lo que puede hacer**, una casilla por cada cosa: **Hablar con el bot (Chat with the bot)**, `/status`, `/bots`, **/new en privado** y **/new en grupos**, **/home en privado** y **/home en grupos**, **/chats y /bind en privado** y **/chats y /bind en grupos** (para que un compañero pueda iniciar un chat privado nuevo sin reiniciar el chat compartido del grupo), `/rename`, `/sync`, `/automations`, `/tasks`, **/tasks: cerrar tareas (Done, Cancel)**, `/run` y **Ver detalles de errores (chats privados) / See error details (private chats)** (el botón [Details] bajo una respuesta fallida). Con `/run`, elige **Todas (All)** u **Solo estas (Only these)** (automatizaciones). `/help` y `/status` siempre funcionan, listan solo lo que el rol puede hacer y muestran el chat vinculado y el estado de la sincronización solo a los roles que pueden cambiarlos; el menú `/` que ve cada persona también sigue su rol.
- **Prompt adicional para el bot de Orca (Extra prompt for the Orca bot)**, añadido a cada mensaje de las personas con ese rol, por ejemplo "Finance user: read-only, answer in plain Spanish". Es una pista para el bot, no un candado: el puente solo hace cumplir las casillas. Las personas nunca lo ven.

Vienen tres roles incluidos (los nombres de los roles incluidos son datos almacenados y el panel siempre los muestra en inglés): **Full access** (todo), **Member** (chatear, `/status`, `/new` en su propio chat privado) y **Stranger** (para **Cualquiera en Telegram**; nunca puede obtener los comandos de riesgo). Añade los tuyos con **Añadir rol (Add role)**, o usa **Copiar roles de (Copy roles from)** para copiarlos de otro puente.

Qué rol se aplica: el rol propio de una persona listada, también en grupos; el rol de un grupo para sus miembros que no están listados; si no, **Member** (restringido) o **Stranger** (abierto). Un comando o botón rechazado recibe una línea sencilla: "Esto no está disponible para ti. Pregunta al dueño del bot."

Tras la actualización que trajo los roles, todos los que ya estaban en la lista conservan **Full access**, así que nada cambia hasta que decidas otra cosa; el panel te pide que revises sus roles una vez.

<p align="center">
  <img src="docs/images/bridge-roles.png" alt="La sección Roles del editor de puentes: Full access, Member y Stranger, con Member abierto para mostrar sus casillas de permisos y el prompt adicional para el bot de Orca" width="420">
</p>

### Usar el bot en un grupo

Los grupos están desactivados en un puente nuevo. Elige por puente en la pestaña Configuración → **Editar** del puente → **Grupos (Groups)**. Cada opción dice qué lee el bot y cuándo responde. "Llamado" significa una mención `@yourbot`, una respuesta a uno de los mensajes del bot o un comando dirigido a él (`/help@yourbot`).

| Opción | Lee | Responde |
|---|---|---|
| **Desactivado (Off)** | nada; abandona cualquier grupo al que lo añadan (la pestaña Logs lo indica) | nunca |
| **Responde cuando lo llaman (Answers when called)** | solo los mensajes que lo llaman; los demás mensajes nunca llegan al bot de Orca | cada mensaje que lo llama |
| **Sigue la conversación, responde cuando lo llaman (Follows the conversation, answers when called)** | todos los mensajes, como contexto | solo cuando lo llaman |
| **Sigue la conversación, participa cuando es útil (Follows the conversation, joins in when useful)** | todos los mensajes | cuando lo llaman, y por su cuenta cuando claramente puede ayudar; si no, guarda silencio (`NO_REPLY`) |
| **Aprende de la conversación, nunca responde (Learns from the conversation, never answers)** | todos los mensajes, guardados y enviados al bot de Orca en lotes para aprender como indique su `SOUL.md` | nunca, ni siquiera cuando lo llaman |

**Aprende de la conversación, nunca responde** no publica nada en el grupo: ni respuesta, ni indicador de escritura, ni línea de "trabajando", ni línea de error. Una `@mention` o una respuesta al bot se lee como cualquier otra línea. Los comandos para el bot no se ejecutan y no llegan al bot de Orca; los botones de mensajes antiguos del bot en el grupo no hacen nada. La sincronización del lado de Orca omite el chat del grupo (los chats privados siguen sincronizando). Lo que el bot aprende, y dónde lo guarda, depende del `SOUL.md` del bot de Orca.

**Adjuntos en respuestas.** En un grupo, cuando mencionas al bot con `@` en una respuesta a un mensaje que lleva un documento (PDF, hoja de cálculo…), una foto, un video o un mensaje de voz o audio, y quien envió ese mensaje es administrador del grupo (creador o administrador, comprobado con Telegram), el bot descarga ese adjunto y se lo pasa al bot de Orca como si lo hubieras enviado tú: archivos, fotos y videos hasta el límite de 20 MB de los bots de Telegram, y voz y audio transcritos como cualquier mensaje de voz. En los demás casos el bot de Orca solo recibe la etiqueta habitual, como `[file: report.pdf]`: mensaje de un miembro normal, administrador anónimo, reenvío, mensaje del propio bot, archivo de más de 20 MB o comprobación de administrador fallida. Las comprobaciones de administrador se guardan 5 minutos y **Reintentar** no vuelve a descargar el adjunto. Los chats privados no cambian: los adjuntos que envías allí ya llegan directamente al bot. Requiere un modo en el que el bot responde cuando lo llaman, así que no hace nada en **Aprende de la conversación, nunca responde**.

En el modo de aprendizaje, el puente no envía cada mensaje por separado. Guarda los mensajes de cada grupo en un archivo en este ordenador (`~/.orca-telegram-bridge/learning/<bridge id>/<group id>.txt`), así que un reinicio no pierde ninguno. En el intervalo fijado en **Enviar lo aprendido cada (horas) / Send what it learned every (hours)** (se muestra bajo esta opción; de 1 a 168 horas, por defecto 6), envía el archivo de cada grupo al bot de Orca en un solo mensaje. Cuando funciona, el archivo se vacía y el chat de Orca del grupo se reinicia, de modo que el siguiente lote empieza un chat nuevo: el bot de Orca conserva solo lo que anotó (por ejemplo en `MEMORY.md`). Cuando falla, los mensajes permanecen y van con el siguiente lote. Un grupo sin mensajes nuevos no envía nada. Para enviarlos antes de tiempo, abre el editor del puente y haz clic en **Enviar ahora (Send now)** bajo ese campo (se muestra una vez guardado el modo de aprendizaje). Envía de la misma manera lo que cada grupo ha guardado hasta ahora y reinicia la cuenta; si no hay nada guardado, lo dice y no envía nada. Las imágenes, los archivos, los videos y los mensajes de voz se guardan como una marca (`[image]`, `[file: name]`, `[video: name]`, `[voice message]`) con su pie; su contenido no se envía.

La mención se elimina antes de que el texto vaya al bot de Orca. Con las dos opciones **Sigue la conversación (Follows the conversation)**, cada mensaje del grupo inicia un turno del bot de Orca, así que un grupo muy activo cuesta más (el modo de aprendizaje cuesta un turno por grupo por lote). Los mensajes que no llaman al bot nunca reciben indicador de escritura ni línea de error en el grupo; los problemas van a la pestaña Logs. Estas opciones solo funcionan con **Solo estas personas y grupos**; mientras el puente está abierto a todos, el bot solo lee los mensajes que lo llaman (y nada en el modo de aprendizaje), para que los desconocidos en un grupo muy activo no puedan iniciar una ejecución de Orca con cada línea.

Un puente actualizado desde la versión 0.4.0 o anterior empieza con **Responde cuando lo llaman**, el comportamiento que tenía antes. Un puente que usaba **All messages** y se guardó por última vez antes de la 0.8.0 empieza con **Sigue la conversación, participa cuando es útil**, así que sigue respondiendo en el grupo. Un puente guardado en la 0.8.0 conserva la opción de respuesta que guardó entonces.

**Publicar una línea en el grupo cuando alguien cambie su chat compartido, la sincronización o ejecute una automatización (Post a line in the group when someone changes its shared chat, sync or runs an automation)** (bajo las opciones, desactivado por defecto) avisa a todos en el grupo, por ejemplo "@joao started a new chat". Consulta [Registro de auditoría](#registro-de-auditoría).

<p align="center">
  <img src="docs/images/bridge-editor-groups.png" alt="La parte inferior del editor de puentes: las cuatro opciones de Groups, el interruptor del aviso en el grupo, Features (mensajes de voz, proveedor y clave de transcripción, sincronización del lado de Orca) y la sección Advanced abierta con idioma de respuesta, tiempo de espera de respuesta, proxy HTTP y modelo de transcripción" width="420">
</p>

Telegram decide dos cosas que el plugin no puede cambiar. Configúralas para el bot en `@BotFather`; después de que el bot se haya conectado una vez, el editor del puente avisa en **Grupos** cuando una de ellas bloquea la opción que elegiste:

- **Allow Groups?** (`/setjoingroups`): debe estar activado, o Telegram se niega a añadir el bot a un grupo.
- **Privacy mode** (`/setprivacy`; [Telegram: privacy mode](https://core.telegram.org/bots/features#privacy-mode)): activado por defecto. Mientras está activado, el bot recibe solo los mensajes dirigidos a él, como los comandos que se le dirigen y las respuestas a sus propios mensajes: las opciones **Sigue la conversación** no funcionan, y **Aprende de la conversación (Learns from the conversation)** no recibe ningún mensaje de grupo normal (no ejecuta comandos y nunca publica). Elige **Disable**, luego quita el bot del grupo y vuelve a añadirlo; Telegram aplica el cambio solo entonces. Un bot que es administrador del grupo recibe todos los mensajes de cualquier modo.

Después:

1. Añade el bot al grupo en Telegram (menú del grupo → **Add members**).
2. Habla con él como lo permita la opción de **Grupos**.
3. Para restringir el acceso a este grupo, añade el ID del grupo en **Solo estas personas y grupos**. Cuando se añade el bot a un grupo, la pestaña **Logs** muestra su ID: `Added to group -100… (<title>): the bot is a member.`, con una advertencia de privacidad cuando el modo de privacidad impide que le lleguen mensajes. El ID también aparece en la pestaña **Chats** (`TG -100… -> …`) después de que el bot procese un mensaje allí. En modo restringido, un mensaje de grupo bloqueado también lo registra: `Blocked unauthorized Telegram user <ID> (…) in group -100…`.

En un grupo, todos ven las respuestas del bot y todo el grupo comparte un único chat de Orca: `/new`, `/bind` y `/home` lo cambian para todos en ese grupo.

## Mensajes de voz

Los bots de Orca ejecutan CLI de agentes que leen texto, así que el plugin transcribe primero los mensajes de voz. Actívalo por puente en la pestaña Configuración (Setup) → **Editar (Edit)** del puente:

1. Activa **Mensajes de voz (Voice messages)**.
2. Elige el **Proveedor de transcripción (Transcription provider)**:
   - **OpenRouter**: una clave para varios modelos de voz a texto; modelo por defecto `openai/whisper-large-v3`. Clave en [openrouter.ai/keys](https://openrouter.ai/keys).
   - **OpenAI**: modelo por defecto `gpt-transcribe`. Clave en [platform.openai.com/api-keys](https://platform.openai.com/api-keys).
   - **Custom (OpenAI-compatible)**: cualquier servidor que admita `POST /audio/transcriptions`, por ejemplo un `audiocpp_server` local de [audio.cpp](https://github.com/0xShug0/audio.cpp). Escribe su **URL base del servidor (Server base URL)** (`http://127.0.0.1:8080/v1`, sin usuario ni contraseña). El **Modelo de transcripción (Transcription model)** es el ID del modelo en ese servidor; algunos, como audio.cpp, lo exigen. La clave de API es opcional.
3. Opcional, para OpenRouter y OpenAI: otro **Modelo de transcripción (Transcription model)**, en **Avanzado (Advanced)**. Déjalo vacío para el valor por defecto.
4. Pega la **Clave de API de transcripción (Transcription API key)** y haz clic en **Guardar (Save)**. Orca la guarda cifrada, como el token del bot. Al cambiar a **Custom** o desde él, o a un servidor propio con otra dirección, se borra la clave guardada, salvo que escribas una nueva.

Luego un mensaje de voz, o un archivo de audio (mp3, m4a, ogg, wav, flac, webm), llega al bot de Orca como `[Voice message, transcribed] <text>`, después del pie si lo hay. El bot responde al texto; la transcripción no se publica de vuelta en Telegram y nunca se escribe en los logs.

- El audio va al proveedor elegido. OpenRouter y OpenAI cobran por minuto de audio. Los archivos de más de 20 MB se rechazan: Telegram no permite que un bot descargue archivos mayores.
- OpenAI y OpenRouter aceptan el OGG/Opus que envía Telegram. Algunos servidores propios solo aceptan WAV: cuando un servidor Custom rechaza un archivo (HTTP 400, 415 o 422), el puente lo convierte a WAV con ffmpeg y lo envía una vez más. Así, con un servidor de ese tipo, cada mensaje de voz primero se rechaza y luego se reenvía. Hace falta ffmpeg en el ordenador donde corre Orca, y sirve para unos 13 minutos de audio como máximo (25 MB en WAV).
- El proxy HTTP del puente, si está configurado, también se usa para la transcripción, salvo con un servidor Custom de URL `http://`. Con `http://` hacia otra máquina, el audio y la clave viajan sin cifrar.
- Con **Mensajes de voz** desactivado, o activado sin clave (**Custom** no la necesita), el remitente recibe una respuesta breve indicando que los mensajes de voz no están habilitados para este bot.
- Si la transcripción falla, el remitente recibe una respuesta breve con el motivo, y la pestaña Logs tiene los detalles.

## Imágenes y archivos del bot de Orca

Un bot de Orca solo puede responder en texto, así que el plugin le da una convención: para enviar una imagen o un archivo, el bot lo escribe en su propia línea así

```markdown
![CPU usage, last hour](/path/to/cpu.png)
```

La ruta es una ruta absoluta en el ordenador donde se ejecuta Orca (`/home/…`, `C:\…`, `file://…` y `~/…` funcionan), o un enlace https.

El plugin informa de esto al bot de Orca en cada mensaje, quita esas líneas de la respuesta, envía el texto y luego envía cada archivo con su pie. Funciona para las respuestas directas y para la [sincronización Orca → Telegram](#funciones).

<p align="center">
  <img src="docs/images/outbound-image-telegram.png" alt="La respuesta del bot de Orca en un chat de Telegram, un breve resumen de CPU seguido de un gráfico de líneas del uso de CPU en la última hora, con el pie &quot;CPU usage, last hour&quot;" width="420">
</p>

- Las **imágenes** (PNG, JPEG, GIF, WEBP) van como fotos. El plugin comprueba el contenido del archivo, no solo su extensión. Una foto que Telegram rechaza (demasiado grande o demasiado larga) se vuelve a enviar como archivo.
- **Documentos**: PDF, CSV, TSV, TXT, MD, XLSX, XLS, DOCX, DOC, PPTX, PPT, ODT, ODS, ODP.
- **Enlaces https** a imágenes o documentos: Telegram los descarga él mismo, así que nada sale de tu ordenador.
- Límites de Telegram: fotos de hasta 10 MB (5 MB por enlace), documentos de hasta 50 MB (20 MB por enlace).
- Un archivo que falta, es demasiado grande o no está permitido no se envía; el chat recibe una línea breve con el nombre del archivo (nunca la ruta completa) y el motivo.

**Los archivos de tu ordenador solo se envían cuando el puente está restringido** a [Solo estas personas y grupos (Only these people and groups)](#quién-puede-hablar-con-el-bot). Mientras el bot está abierto a todos, una referencia a un archivo recibe una línea breve de "only when restricted", para que un desconocido no pueda pedirle tus archivos al bot; los enlaces https siguen funcionando. La misma regla ya se aplica a la sincronización Orca → Telegram y a las opciones de grupo **Sigue la conversación (Follows the conversation)**.

Incluso restringido, el bot de Orca lee los archivos con tus derechos, y una persona permitida puede pedirle uno. El plugin siempre rechaza los archivos en carpetas de credenciales (`.ssh`, `.gnupg`, `.aws`, `.azure`, `.kube`, `.docker`, `.config/gcloud`) y los archivos `.env`, incluso mediante un acceso directo o enlace, y envía solo los tipos de imagen y documento de arriba. Permite solo a personas de confianza si el bot puede ver documentos privados.

## Tareas

`/tasks` (alias `/items`, `/todo`) muestra las tareas del bot de Orca al que está vinculado este chat. Funciona igual en privado y en grupos.

- **Categorías.** Un mensaje con un botón por categoría y su recuento: Te necesita, En curso, En espera, Planificadas, Cerradas.
- **Lista.** Toca una categoría: sus tareas, 5 por página, con `‹` `›` para paginar y Volver. Toca el botón `#N` de una tarea para abrirla.
- **Detalle.** La línea de tiempo de la tarea (comentarios, cambios de estado, ediciones, y cuándo cada worker vinculado empezó y terminó, con su resultado en una línea), `‹ anteriores` / `recientes ›`, Actualizar y Volver.
- **Responder una pregunta.** Si la tarea tiene una pregunta pendiente con opciones, toca una opción y confirma. El puente comprueba que la pregunta sigue siendo la misma y avisa al bot de Orca en el chat para que la registre.
- **Done y Cancel.** Las tareas abiertas tienen ambos botones. Cada uno pide confirmación en Telegram antes; tras confirmar, el puente avisa al bot de Orca en el chat y el bot cierra la tarea él mismo, así que no es instantáneo: la pantalla dice "Enviado al bot" y la lista la muestra como cerrada cuando el bot ya lo hizo. Si el bot no puede cerrarla (por ejemplo, hay un PR abierto, un worker activo o una espera activa vinculados), te lo dice en el chat; no se fuerza nada.

<p align="center">
  <img src="docs/images/tasks-categories.png" alt="/tasks: las categorías con su recuento" width="260">
  <img src="docs/images/tasks-list.png" alt="/tasks: la lista de tareas de una categoría, con un botón #N por tarea" width="260">
  <img src="docs/images/tasks-detail.png" alt="Detalle de una tarea: tabla de actividad, la pregunta pendiente con botones de opción, Done y Cancel" width="260">
</p>

Las capturas muestran la interfaz en inglés; el bot responde en el idioma de cada chat.

**Quién puede usarlo.** Los roles con el permiso **/tasks**: Full access y Member lo tienen por defecto, Stranger nunca. **Done** y **Cancel** requieren el permiso aparte **/tasks: cerrar tareas (Done, Cancel)** (mismos valores por defecto). Configura ambos en la pestaña Configuración → **Editar** del puente → **Roles**. En un grupo, todos los que pueden usar el bot allí con ese rol ven los títulos de las tareas; desmarca **/tasks** en el rol o grupo que no deba verlos.

**Cómo se envía.** Las pantallas usan mensajes enriquecidos de Telegram (`sendRichMessage` / `editMessageText` con `rich_message`, Bot API 10.3+): tablas reales, hasta 32768 caracteres. Si Telegram no acepta uno, la misma pantalla sale como mensaje simple con los botones abajo, y el log lo avisa una vez. Los ids internos nunca se muestran y los secretos se ocultan.

**Límites.** Snooze (posponer) no está disponible: la CLI de Orca no tiene comando para ello. Más en `specs/SPEC-tasks.md`, `SPEC-task-detail.md`, `SPEC-task-actions.md`, `SPEC-rich-message.md` y `SPEC-rich-buttons.md`.

## Respuestas largas y errores

- **Línea de trabajando (Working line)**: cuando el bot de Orca tarda más de 20 segundos, el chat recibe un mensaje "⏳ Trabajando… 20s" que va contando (se edita, no se repite). Se elimina en cuanto vuelve la respuesta, o nada (`NO_REPLY`). Las líneas de grupo que no llamaron al bot nunca reciben una.
- **Errores sencillos**: una respuesta fallida es una línea en el idioma del chat, sin texto técnico: el bot sigue trabajando y pasó del tiempo de espera, no se pudo alcanzar Orca en el ordenador, o algo salió mal. La causa técnica queda en la pestaña **Logs**.
- **[Details]**: en un chat privado, las personas cuyo rol tiene **Ver detalles de errores (See error details)** pueden ver la causa técnica (tokens enmascarados).
- **[Try again]**: se muestra solo cuando es seguro que el mensaje nunca llegó al bot de Orca (el comando de Orca ni siquiera pudo iniciarse). Orca no puede cancelar una respuesta en curso, así que tras un tiempo agotado o cualquier fallo posterior no hay Try again: la primera ejecución puede seguir en marcha y una segunda podría repetir una acción. Solo puede pulsarlo quien envió el mensaje, dentro de 30 minutos.

## Comandos de Telegram

Cada comando necesita su permiso en el [rol](#roles) del remitente; `/help` siempre funciona y lista solo los comandos que el rol permite.

| Comando | Descripción | Permiso del rol |
| --- | --- | --- |
| `/help` | Muestra el bot de Orca actual, el chat, el estado de la sincronización y los comandos que puedes usar | siempre |
| `/new` | Reinicia la vinculación de este chat y empieza un chat de Orca nuevo | `/new` en privado, o en grupos |
| `/home` | Vincula este chat al Home Chat del bot de Orca | `/home` en privado, o en grupos |
| `/bots` | Lista los bots de Orca de este ordenador | `/bots` |
| `/use <name>` | Indica a qué bot de Orca está fijado este bot de Telegram (no se puede cambiar desde Telegram) | `/bots` |
| `/chats` | Lista los chats recientes de Orca con botones inline de bind / new / home | `/chats` y `/bind` en privado, o en grupos |
| `/bind <chatId>` | Vincula este chat a un chat existente de Orca | `/chats` y `/bind` en privado, o en grupos |
| `/rename <title>` | Cambia el nombre del chat de Orca vinculado | `/rename` |
| `/sync [on\|off]` | Alterna o fija la sincronización Orca → Telegram | `/sync` |
| `/automations` | Lista las automatizaciones de Orca que tu rol puede ejecutar, con botones Run | `/automations` (los botones necesitan `/run`) |
| `/tasks` | Explora las tareas del bot de Orca por estado (alias `/items`, `/todo`): toca una categoría y usa `‹` `›` para paginar y Volver | `/tasks` (Full access y Member por defecto; todos los que lo tienen ven lo mismo: listas numeradas con la pregunta de lo que te necesita y el detalle de cada tarea) |
| `/run <id>` | Ejecuta una automatización de Orca ahora | `/run` (todas, o solo las automatizaciones elegidas para el rol) |
| `/status` | Muestra el estado del bot de Telegram, del bot de Orca, del chat, de la sincronización y del polling | `/status` |

## Registro de auditoría

La pestaña **Auditoría (Audit)** (junto a Logs) responde "quién hizo qué, y cuándo": sigue al bot seleccionado como Chats y Logs.

- **Desde Telegram**: `/run` y los botones Run (con el nombre de la automatización), `/sync`, `/new`, `/home`, `/bind`, vinculaciones de `/chats` y `/rename`, los botones [Try again] y [Details], y todo comando, botón o mensaje que un rol rechazó. Cada entrada tiene la hora, la persona (ID de Telegram y @username), el chat, su rol y el resultado (hecho o rechazado).
- **Desde el panel**: cambios en quién puede hablar, roles y asignaciones, el token del bot (solo que cambió, nunca su valor), **Permitir (Allow)**, y puentes añadidos o eliminados.
- **Nunca se registra**: texto de mensajes, títulos de chats, tokens, claves ni prompts de roles.
- Filtra por **Acción (Action)** y **Resultado (Result)**, y usa **Exportar (Export)** para obtener un archivo CSV. Las entradas se conservan 90 días, como máximo 2.000 entre todos los puentes, y permanecen después de eliminar un puente.
- **Aviso en el grupo** (**Editar (Edit)** → **Grupos (Groups)**, desactivado por defecto): un grupo recibe una línea cuando alguien cambia su chat compartido o la sincronización, o ejecuta una automatización, por ejemplo "@joao started a new chat".

## Depuración

<p align="center">
  <img src="docs/images/logs-certificate-error.png" alt="La pestaña Logs con dos advertencias: mensajes de voz no transcritos porque la solicitud a OpenRouter falló con un error de certificado autofirmado" width="420">
</p>

La pestaña **Logs** responde "qué salió mal"; la pestaña **Auditoría (Audit)** responde "quién hizo qué" (consulta [Registro de auditoría](#registro-de-auditoría)).

- La pestaña **Logs** lista las 40 entradas más recientes de hasta 200 almacenadas. Filtra por nivel (Todos los niveles, Errores, Avisos y errores, Solo depuración; en inglés: All levels, Errors, Warnings and errors, Debug only). Las entradas con detalles se expanden para mostrar el contexto del error: argumentos de la CLI de Orca, código de salida y stderr; método de Telegram, estado HTTP y descripción; ids de chat, tiempos y la parte superior de la pila.
- Activa **Log de depuración (Debug logging)** en la pestaña Logs (o el ajuste `debugLogging`, desactivado por defecto) para registrar también entradas `debug`: llamadas a Telegram y a la CLI de Orca con tiempos, inicio/fin del despacho, ciclos de sincronización que reenvían algo, cambios de configuración (solo nombres de campos), inicio/parada/espera del bucle de polling y errores que antes se ignoraban. Vuelve a desactivarlo al terminar; los errores y advertencias conservan sus detalles de todos modos.
- ¿Error `self-signed certificate in certificate chain`? Consulta [Solución de problemas](#self-signed-certificate-in-certificate-chain).
- Todo mensaje y detalle se censura: el token del bot y cualquier patrón `bot<digits>:<secret>` pasan a ser `bot<redacted>`. El texto de los mensajes de usuarios y bots nunca se registra, solo longitudes e ids.
- Para un informe de error, haz clic en **Exportar logs (Export logs)**. Guarda un archivo de texto con una cabecera de diagnóstico (versión del plugin, plataforma, versión de Node, ruta resuelta de la CLI `orca`, estado, configuración sin el token, número de bots y vinculaciones) y todas las entradas almacenadas con sus detalles.

## Solución de problemas

### `self-signed certificate in certificate chain`

**Qué significa.** La pestaña Logs lo muestra como advertencia (captura de pantalla en [Depuración](#depuración)). Algo entre tu ordenador y el servicio vuelve a firmar el HTTPS con su propio certificado: el análisis HTTPS del antivirus (Kaspersky, ESET, Avast, Bitdefender…), una VPN o un proxy corporativo. Tu sistema operativo (Windows, macOS o Linux) confía en ese certificado, así que el navegador funciona, pero el runtime de Node dentro de Orca tiene su propia lista de certificados y lo rechaza. El analizador puede elegir solo algunos sitios; con Kaspersky en Windows vimos interceptado `openrouter.ai` mientras `api.telegram.org` y `api.openai.com` no lo estaban.

**Qué hace el plugin.**

- La **transcripción de voz** (OpenRouter, OpenAI y servidores Custom con HTTPS) confía en el almacén de certificados de tu sistema operativo (Windows, macOS o Linux) además del de Node, como un navegador, así que funciona a través del analizador. La clave de API de transcripción pasa entonces por el analizador.
- **Telegram** conserva a propósito solo la lista propia de Node, porque cada solicitud a Telegram lleva el token del bot. Si el analizador intercepta `api.telegram.org`, el puente se detiene con este error en lugar de entregar el token al analizador.

**Solución: excluye los hosts del análisis HTTPS.** Esto arregla Telegram y además mantiene la clave de transcripción fuera del analizador. Excluye:

```text
api.telegram.org
openrouter.ai
api.openai.com
```

En **Kaspersky** Standard, Plus o Premium ([Kaspersky: encrypted connections settings](https://support.kaspersky.com/kaspersky-for-windows/21.28/157530)):

1. Abre Kaspersky y haz clic en **Settings** (el engranaje de la parte inferior).
2. Ve a **Security settings** y luego haz clic en **Network settings** en el bloque **Advanced settings**.
3. Abre **Encrypted connections scan** y haz clic en **Configure trusted addresses**.
4. Haz clic en **Add**, escribe `api.telegram.org` y haz clic en **Add**. Repite con `openrouter.ai` y `api.openai.com`.

Otros antivirus llaman a la misma opción análisis HTTPS, filtrado SSL/TLS o exclusiones de protección web. Detrás de un proxy corporativo, pide a TI que excluya estos hosts de la inspección TLS.

Luego vuelve a enviar el mensaje de texto o de voz por Telegram. La pestaña Logs muestra el resultado.

### Las solicitudes a Telegram agotan el tiempo en un puente

**Síntoma.** Cada solicitud a Telegram de un puente (`getMe`, `getUpdates`) agota el tiempo en la pestaña Logs, mientras los demás puentes siguen funcionando.

**Averigua dónde falla.** En el mismo ordenador, pregunta a Telegram directamente, primero con un token inventado y luego con el token del puente. En una terminal (macOS, Linux, o Git Bash en Windows), `read -rs` toma el token sin mostrarlo ni guardarlo en el historial del shell; pégalo y pulsa Enter:

```sh
curl -sS -m 40 -w "\nhttp=%{http_code} total=%{time_total}s\n" https://api.telegram.org/bot123456:fake/getMe
read -rs TOKEN
curl -sS -m 40 -w "\nhttp=%{http_code} total=%{time_total}s\n" "https://api.telegram.org/bot$TOKEN/getMe"
unset TOKEN
```

- **Ambos responden rápido** (`401` el inventado, `200` el tuyo): el camino funciona ahora; reinicia el puente con su interruptor **Activo (Active)** y revisa la pestaña Logs.
- **El inventado responde rápido, el tuyo falla** (por ejemplo `502 Bad Gateway` tras unos 16 segundos): la red llega a Telegram, pero la respuesta de Telegram para ese bot falla. Otras personas lo han reportado para bots individuales en [tdlib/telegram-bot-api](https://github.com/tdlib/telegram-bot-api/issues), donde se resolvió por parte de Telegram y un token nuevo para el mismo bot no ayudó. Puedes esperar, o crear un bot nuevo con `@BotFather` (`/newbot`) y pegar su token en el editor del puente; entonces las personas deben abrir el bot nuevo y los grupos deben añadirlo de nuevo. Cuando el bot antiguo vuelva a responder, Telegram entrega de golpe los mensajes enviados mientras estuvo caído.
- **Ambos fallan o se cuelgan**: el problema está entre este ordenador y Telegram (red, proxy, VPN o antivirus); consulta la entrada anterior y el ajuste de proxy HTTP del puente.

Nunca pegues un token de bot en un chat ni en un informe de error; si lo hiciste, revócalo en `@BotFather` (`/mybots` → el bot → **API Token** → **Revoke current token**) y pega el nuevo en el editor.

## Desarrollo y lanzamiento

Para trabajar en el código, usa la [instalación desde un clon local](#desde-un-clon-local-desarrollo). [PUBLISHING.md](./PUBLISHING.md) es el manual completo: la auditoría previa al lanzamiento, las comprobaciones (`orca plugin validate`, `test`, `check`, `release-entry`), el etiquetado de un lanzamiento `vX.Y.Z` y el estado de la ficha en el catálogo.

## Licencia

[MIT](./LICENSE)
