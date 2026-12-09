---
name: xestando
description: "Use when working with the user's business data in Xestando — invoices, expenses, quotes, contracts, payment reminders, contacts, calendar and client visits, email, social posts, templates, reports, company knowledge, files or an online storefront — through the Xestando MCP tools. Explains the approve-in-app flow every write goes through, what may be sent in plain text, and how to connect the account when the Xestando tools are not available yet, as right after installing the plugin."
---

# Trabajar con Xestando

Xestando es la suite de gestión de una pyme, un autónomo o una asesoría española:
facturación, gastos, presupuestos, contratos, cobros, contactos, agenda, ficheros y
comunicaciones. Las tools del servidor `xestando` operan sobre datos reales de su empresa.

## Lo primero: nada se guarda hasta que el usuario lo aprueba

Las tools que crean, envían o publican algo (`mcpCrear*ConfirmacionPush`,
`mcpEmailConfirmationPush`, `mcpSolicitarPagoFacturasConfirmacionPush`,
`mcpPublicar*ConfirmacionPush`, `mcpSolicitar*`) **no lo hacen al momento**. Crean una
operación pendiente, mandan una notificación push a la app de Xestando y devuelven:

- `operationId` / `taskId` — identificador de la operación
- `confirmationUrl` — pantalla donde el usuario la revisa y la aprueba
- `message` — texto ya redactado para enseñar al usuario
- `dataPolicy: "pending-user-approval-in-xestando"`

Reglas:

1. Enseña siempre `message` con el `confirmationUrl` tal cual, como enlace.
2. **Nunca digas que la factura, el gasto, el contrato o el correo se ha creado.** Se ha
   *propuesto*; se completa cuando el usuario lo aprueba.
3. Para saber cómo acabó, vuelve a llamar a la misma tool **solo** con `operationId`
   (o `taskId` / `confirmationId`). Devuelve el estado: pendiente, aprobado, rechazado,
   caducado o fallido, con su resultado.
4. No repitas la llamada creyendo que falló: cada llamada nueva crea otra operación y otra
   notificación. Si no sabes cómo acabó, consulta con `operationId`.
5. `requireDeviceVerification: true` pide confirmar esa operación con passkey. Úsalo en lo
   delicado o irreversible; solo se aplica si el titular deja esa decisión a cada tarea.

## Qué va en claro y qué no

**En claro (textos de negocio):** conceptos y líneas de facturas, gastos, presupuestos y
contratos; observaciones; el nombre del cliente tal como lo dice la persona; nombre,
apellidos y nombre comercial de un contacto nuevo; el número de una factura; búsquedas
y consultas al conocimiento; plantillas HTML; asunto y cuerpo de un correo; nombre y
descripción de un evento; el dictado de una visita y el mensaje de un aviso de pago.
Cada campo tiene un tope (240 caracteres un concepto, 1.000 unas observaciones). Si te
pasas, la tool rechaza la llamada: acorta el texto y díselo al usuario, no lo recortes
en silencio.

**Solo marcadores o referencias:** emails, teléfonos, NIF/CIF/DNI, IBAN y direcciones
solo admiten marcadores protegidos (`~REDACTED:TIPO#HASH~`) de la propia cuenta, tal como
los devolvió otra tool. Las fichas se citan por su referencia UUID (`id`, `referenciaId`,
`clienteId`, `providerId`). Si el usuario te da un email, un teléfono o un NIF que Xestando
no tiene, no lo mandes: se completa en Xestando al aprobar.

**Contenido público:** el texto de un post en redes y el nombre, el asunto y el HTML de una
campaña de email van en claro y **no** pueden llevar marcadores. Los destinatarios de una
campaña sí son marcadores.

**Respuestas:** las fichas de clientes, proveedores y empleados llegan con los datos de
contacto como marcadores. La búsqueda en el conocimiento y la preparación de citas
responden en claro.

Si una tool responde con el error genérico «Usa solo los campos publicados…», revisa que
no hayas mandado un campo que no está en su esquema, un dato de contacto en claro o un
texto más largo de lo permitido.

## Resolver personas antes de escribir

No inventes identificadores.

- **Facturas:** pon el nombre del cliente en `cliente`; la tool localiza la ficha. Si
  responde con `clienteOpciones`, pregunta en el chat cuál es y vuelve a llamar con su
  `clienteId`. Sin cliente prepara una factura simplificada.
- **Presupuestos, gastos y citas** necesitan la referencia: `mcpSeleccionarFicha`
  (`tipo`, `busqueda`) devuelve `opciones[].id`; `mcpObtenerPersonas` y
  `mcpObtenerEmpleados` devuelven `referenciaId` y los `canales` de cada persona;
  `obtenerClientes` / `obtenerProveedores` dan listados.
- Si hay varios candidatos parecidos, o debe decidirlo la persona, **no elijas tú**:
  `mcpSolicitarSeleccion` le manda una pantalla por push. La conversación no se reanuda
  sola: pídele que te avise al elegir y vuelve a llamar con `seleccionId`.
- Si la persona no existe, propón darla de alta con `mcpCrearContactoConfirmacionPush`
  (`name`, `surnames`, `tradeName` en claro; `contactType` `CLIENT` o `PROVIDER`).

## Campos de las tools de escritura

- **Factura** (`mcpCrearFacturasConfirmacionPush`): `cliente` o `clienteId`, `concepto`,
  `importe` (total), `fecha` opcional (`yyyy-MM-dd`; sin ella, hoy), `moneda` `eur`,
  `emisorId`. Un lote de hasta 100 va en `facturas`, cada una con esos campos.
- **Gasto** (`mcpCrearGastosConfirmacionPush`): `providerId`, `numero` (de la factura del
  proveedor), `concepto`, `importe` (total con impuestos, antes de retención),
  `importeBase` (base sin impuestos), `iva`, `retencion`, `fecha`, `moneda`. Varios
  gastos van en `gastos` (hasta 100).
- **Presupuesto** (`mcpCrearPresupuestoConfirmacionPush`): `clienteId`, `emisorId`,
  `fecha`, `fechaValidez`, `observaciones` y `lineas` con `concepto`, `cantidad`,
  `precioUnitarioSinIva`, `descuento`, `iva` y `retencion`. Por defecto: hoy, 30 días de
  validez, EUR, IVA 21 % y retención 0 %.
- **Contrato** (`mcpCrearContratoConfirmacionPush`): ver la skill `contrato`.
- **Aviso de pago** (`mcpSolicitarPagoFacturasConfirmacionPush`): ver la skill `cobros`.
- **Evento** (`mcpCrearEventoCalendarioConfirmacionPush`): `nombre`, `fechaInicio` y
  `fechaFin` en ISO-8601 (`2026-07-15T10:00`; sin fin dura una hora), `descripcion`,
  `empleadoId`, `clienteId`. Ver la skill `cita`.
- **Plantilla** (`mcpCrearPlantillaConfirmacionPush`): `nombre`, `descripcion` y el HTML
  (Velocity) en `contenido`. Al aprobarse devuelve `plantillaId`.

## Prompt Shield

Los marcadores `~REDACTED:TIPO#HASH~` se conservan tal cual al pasarlos a otra tool; no
intentes reconstruirlos. Si el usuario quiere ver el valor real, no lo muestres en el
chat: ofrécele `https://app.xestando.com/deofuscate/{marcador}` (codifica `#` como `%23`).
Esa pantalla usa su sesión y solo enseña valores de su cuenta.

## Importes, impuestos y fechas

- En las líneas de presupuestos y contratos el precio es **sin IVA**; en el atajo de
  factura y en los gastos, `importe` es el total con impuestos.
- IVA habitual 21, 10, 4 o 0; retención de IRPF habitual 15 o 7 en autónomos.
- Si el usuario no da fecha, no se la pidas. Moneda por defecto EUR.
- Redondea a dos decimales y no ajustes totales «a mano». Si te pasan un total con IVA
  incluido, dilo al desglosar.

## Conocimiento, ficheros y plantillas

- `searchKnowledge` busca en los documentos que la empresa ha añadido al conocimiento
  (`consulta`, `tipo` `conocimiento` o `normas`, `carpeta`, `limite`) y devuelve
  fragmentos en claro con su documento. Solo lectura.
- `mcpFileStorageApi` consulta el gestor de ficheros (`mode` `list-dirs`, `list-files`,
  `filesystem-usage`). Solo lectura. Las tools `mcpApp*` abren interfaces de Xestando; no
  las uses desde el terminal.
- Con ficheros locales (PDF de una factura, extracto, hoja de cálculo) enseña primero lo
  extraído y de qué fichero, y solo después lanza la confirmación. Manda solo los campos
  publicados, nunca el fichero entero.

## Pedir información a una persona

`mcpSolicitarInformacionPersona` (push o correo) y `mcpSolicitarInformacionWhatsapp`
solo admiten `destinatario` (el `referenciaId`), `tipo` y `campo`: `estadoTrabajo`,
`disponibilidad` o `revision`. No hay preguntas libres. WhatsApp no cubre empleados.

## Publicaciones y campañas

`mcpPublicarRedesSocialesConfirmacionPush` (Facebook, Instagram, LinkedIn; imágenes por
URL pública) y `mcpCrearCampanaEmailConfirmacionPush` (HTML de email con estilos en línea)
preparan la publicación o la campaña; el usuario la revisa y la aprueba en Xestando.

## Si las tools no aparecen o no responden

Mientras el servidor `xestando` no esté conectado, sus tools no aparecen. Pasa justo
después de instalar el plugin. En ese caso no inventes datos ni pases a otra cosa: explica
cómo conectarlo, en el idioma del usuario.

1. En Claude Code, ejecutar `/mcp`, elegir `xestando` y pulsar «Authenticate». En Claude.ai
   o Cowork, conectar Xestando en Ajustes → Conectores.
2. En la página de Xestando que se abre, entrar o crear una cuenta gratis. Con Google se
   vuelve directamente. Si se registra con correo, tiene que abrir el enlace de activación
   en ese mismo navegador y entrar: la conexión sigue sola.
3. Si el asistente dejó de esperar mientras activaba la cuenta, repetir el paso 1.

Para aprobar lo que prepares le vendrá bien la app de Xestando en el móvil, o
`app.xestando.com` en el navegador.

Un 401 significa que la sesión OAuth con `oauth2.xestando.com` ha caducado: los mismos
pasos la renuevan. `healthCheck` comprueba que el servidor responde.
