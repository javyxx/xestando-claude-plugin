---
name: presupuesto
description: "Prepara un presupuesto en Xestando a partir de un alcance o de código del repo"
argument-hint: "[cliente y alcance del trabajo]"
---

Prepara un presupuesto en Xestando para: $ARGUMENTS

Pasos:

1. Si el alcance sale del repositorio en el que estás (una feature, un issue, un plan de
   migración), revisa el código o los documentos necesarios para estimar de verdad, y
   parte el trabajo en partidas con horas o unidades. `searchKnowledge` puede aportar
   tarifas o normas de la empresa si las tiene en el conocimiento.
2. Localiza el cliente con `mcpSeleccionarFicha` (`tipo=cliente`) o `mcpObtenerPersonas`:
   el presupuesto necesita su referencia en `clienteId`. Si la elección no es evidente,
   `mcpSolicitarSeleccion`.
3. Enseña la estimación al usuario antes de mandar nada: `lineas` con `concepto` (en
   claro, hasta 240 caracteres), `cantidad`, `precioUnitarioSinIva`, `descuento`, `iva` y
   `retencion`; `observaciones` si hacen falta (hasta 1.000). Sin fecha, validez, moneda,
   IVA o retención, la tool usa hoy, 30 días, EUR, 21 % y 0 %.
4. Llama a `mcpCrearPresupuestoConfirmacionPush` y muéstrale el `confirmationUrl`.

No maquilles la estimación: si una partida es incierta, dilo en su concepto. Si el
cliente acepta y el trabajo es recurrente, la skill `contrato` lo convierte en un
contrato que firma y paga desde un enlace.
