---
name: gasto
description: "Registra gastos en Xestando leyendo facturas o tickets del disco"
argument-hint: "[ruta a factura/ticket, carpeta, o descripción del gasto]"
---

Registra en Xestando el gasto o los gastos de: $ARGUMENTS

Pasos:

1. Si son ficheros o una carpeta, léelos (PDF, imagen, CSV, hoja de cálculo) y extrae de
   cada uno: proveedor, número de factura, fecha, concepto, base, IVA, retención y total.
   No envíes el NIF ni la dirección: se resuelven con la ficha del proveedor.
2. Localiza cada proveedor con `mcpSeleccionarFicha` (`tipo=proveedor`) o
   `mcpObtenerPersonas` (`tipo=proveedor`). Su `id` / `referenciaId` va en `providerId`.
   Si no está dado de alta, propón `mcpCrearContactoConfirmacionPush`
   (`contactType=PROVIDER`) antes de seguir.
3. Presenta una tabla con lo extraído y el fichero de origen de cada línea, para que el
   usuario detecte errores de lectura antes de mandar nada.
4. Llama a `mcpCrearGastosConfirmacionPush` con todos los gastos en `gastos` (hasta 100
   por llamada; si hay más, agrupa en tandas y dilo). Cada gasto lleva `providerId`,
   `numero`, `concepto`, `importe` (total con impuestos, antes de retención),
   `importeBase` (base sin impuestos), `iva`, `retencion` y `fecha` (`yyyy-MM-dd`).
5. Muestra el `confirmationUrl` para que los revise y los apruebe.

Si algún importe no cuadra con el total del documento, no lo ajustes en silencio:
señálalo como dudoso.
