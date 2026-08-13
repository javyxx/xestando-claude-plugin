---
name: xestando
description: Use when working with the user's business data in Xestando — creating invoices, expenses, quotes, contacts, calendar events, email or LinkedIn posts, generating PDF reports, or reading clients, providers, employees and stored files through the Xestando MCP tools. Explains the approve-in-app flow that every write goes through.
---

# Trabajar con Xestando

Xestando es la suite de gestión (facturación, gastos, presupuestos, contactos, ficheros,
comunicaciones) de una pyme o autónomo español. Las tools `mcp*` del servidor `xestando`
operan sobre datos reales de su empresa.

## Lo primero: nada se guarda hasta que el usuario lo aprueba

Las tools de escritura (`mcpCrear*ConfirmacionPush`, `mcpEmailConfirmationPush`,
`mcpPublicarPostLinkedInConfirmacionPush`, `mcpSolicitar*Push`) **no guardan nada**.
Crean una tarea pendiente, mandan una notificación push a la app de Xestando y devuelven:

- `taskId` / `operationId` — identificador de la operación
- `confirmationUrl` — pantalla donde el usuario revisa, edita y aprueba
- `message` — texto ya redactado para enseñar al usuario
- `dataPolicy: "pending-user-approval-in-xestando"`

Reglas al usar una de estas tools:

1. Enseña siempre `confirmationUrl` al usuario, tal cual, como enlace.
2. **Nunca digas que la factura, el gasto o el correo se ha creado.** Se ha *propuesto*.
3. Para saber el desenlace, vuelve a invocar la misma tool pasando `operationId`
   (o `taskId`). Devuelve el estado: aprobado, rechazado, expirado, con su resultado.
4. No repitas la llamada creyendo que falló: cada llamada nueva genera otra tarea y otra
   push. Si no sabes cómo acabó, consulta con `operationId`.
5. Algunas operaciones pueden exigir verificación del dispositivo o passkey; si la
   respuesta lo indica, dile al usuario que la complete en la app.

## Resolver personas antes de escribir

No inventes NIF, direcciones ni identificadores. Antes de crear una factura, un gasto o un
presupuesto, localiza la ficha real:

- `mcpObtenerPersonas` — clientes, proveedores y empleados (filtra por `tipo`, `busqueda`).
  Devuelve `referenciaId`, que es lo que esperan las demás tools, y los canales por los que
  se le puede pedir información.
- `obtenerClientes` / `obtenerProveedores` — listados directos.
- `mcpObtenerEmpleados` — solo empleados, con puesto y estado.

Si la persona no existe en Xestando, propón crearla con `mcpCrearContactoConfirmacionPush`
antes de seguir, o avisa al usuario de que la factura la creará con los datos que le des.

## Importes, impuestos y fechas

- Las líneas se expresan con precio unitario **sin IVA**; el IVA (21, 10, 4, 0) y la
  retención de IRPF (habitualmente 15 o 7 en autónomos) van por línea.
- Si el usuario no da fecha, no se la pidas: la tool usa la fecha actual.
- Moneda por defecto EUR. Redondea a dos decimales y no ajustes totales «a mano»:
  manda las líneas y deja que Xestando calcule.
- Si el usuario te pasa un total con IVA incluido, dilo explícitamente al desglosar,
  para que pueda corregirte en la pantalla de confirmación.

## Datos que salen del terminal

`mcpFileStorageApi` es de solo lectura y sirve para explorar el gestor de ficheros
(`mode=filesystem-api`, `list-dirs`, `list-files`, `filesystem-usage`).

Cuando conviertas ficheros locales (PDF de una factura, extracto, hoja de cálculo) en
gastos o facturas, enseña primero al usuario lo que has extraído y de qué fichero, y solo
después lanza la tool de confirmación. Los ficheros del disco pueden contener datos de
terceros: no los mandes enteros si basta con los campos del asiento.

Si un texto llega ofuscado por Prompt Shield y de verdad necesitas el original, usa
`mcpSolicitarDeofuscacionTextoPush` con un `reason` concreto; el usuario decide.

## Informes

`mcpCrearInformePdfDesdeHtml` recibe HTML que hayas generado tú, y tras la aprobación del
usuario lo convierte en PDF y lo guarda en «Recibido de la IA». Escribe HTML autocontenido
(estilos en línea, sin recursos externos) y en el idioma del usuario.

## Si las tools no responden

Un 401 significa que la sesión OAuth con `oauth2.xestando.com` no está iniciada o ha
caducado: dile al usuario que ejecute `/mcp` y complete el login en el navegador. La tool
`healthCheck` sirve para comprobar que el servidor responde.
