---
name: factura
description: "Prepara una factura o un lote de facturas en Xestando a partir de una descripción o de un fichero"
argument-hint: "[cliente y conceptos, o ruta a un fichero]"
---

Prepara en Xestando la factura o las facturas de: $ARGUMENTS

Pasos:

1. Si el argumento apunta a un fichero o una carpeta (PDF, imagen, parte de horas, CSV,
   albarán…), léelo y extrae cliente, concepto e importe de cada factura. No extraigas
   ni envíes el NIF ni la dirección: Xestando los toma de la ficha.
2. Pon en `cliente` el nombre tal como lo dice el usuario o el documento; la tool localiza
   la ficha. Si ya tienes la referencia, usa `clienteId`.
3. Monta cada factura con `concepto` (en claro, hasta 240 caracteres) e `importe` (total).
   La fecha es opcional (`yyyy-MM-dd`); si no la da el usuario, no la pidas. Moneda `eur`.
4. Si son varias, van todas en `facturas` en una sola llamada (hasta 100).
5. Enseña al usuario el desglose y espera su visto bueno si algún dato es una suposición.
6. Llama a `mcpCrearFacturasConfirmacionPush` y muéstrale el `confirmationUrl`.

Si la tool responde con `clienteOpciones` (el nombre coincide con varias fichas), no crea
nada: pregunta en el chat cuál es y vuelve a llamar con su `clienteId`. Si el cliente no
existe, dilo y propón darlo de alta con `mcpCrearContactoConfirmacionPush`.

La factura no queda emitida hasta que la apruebe en Xestando. Para saber cómo acabó,
consulta la tool con el `operationId`. Para pedir después el pago, usa la skill `cobros`.
