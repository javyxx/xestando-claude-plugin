---
description: Prepara una factura en Xestando a partir de una descripción o de un fichero
argument-hint: [cliente y conceptos, o ruta a un fichero]
---

Prepara una factura en Xestando con esto: $ARGUMENTS

Pasos:

1. Si el argumento apunta a un fichero del proyecto (PDF, imagen, hoja de horas, CSV,
   albarán…), léelo y extrae de ahí cliente, conceptos, cantidades e importes.
2. Localiza el cliente con `mcpObtenerPersonas` (`tipo=cliente`). Si hay varios candidatos,
   pregunta cuál. Si no existe, dilo antes de continuar.
3. Monta las líneas con concepto, cantidad, precio unitario **sin IVA**, descuento, IVA y
   retención. No inventes datos fiscales que no tengas.
4. Enseña al usuario el desglose (base, IVA, retención, total) y espera su visto bueno
   si algún dato es una suposición tuya.
5. Llama a `mcpCrearFacturasConfirmacionPush` y muéstrale el `confirmationUrl` devuelto.

La factura no queda emitida hasta que la apruebe en Xestando. Si quiere saber cómo acabó,
vuelve a invocar la tool con el `operationId`.
