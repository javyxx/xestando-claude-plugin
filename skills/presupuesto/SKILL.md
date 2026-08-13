---
description: Prepara un presupuesto en Xestando a partir de un alcance o de código del repo
argument-hint: [cliente y alcance del trabajo]
---

Prepara un presupuesto en Xestando para: $ARGUMENTS

Pasos:

1. Si el alcance sale del repositorio en el que estás (una feature, un issue, un plan de
   migración), revisa el código o los documentos necesarios para estimar de verdad, y
   parte el trabajo en partidas con horas o unidades.
2. Localiza el cliente con `mcpObtenerPersonas` (`tipo=cliente`).
3. Enseña la estimación al usuario antes de mandar nada: partidas, unidades, precio
   unitario sin IVA, IVA y retención. Deja claro qué has supuesto.
4. Llama a `mcpCrearPresupuestoConfirmacionPush` y muéstrale el `confirmationUrl`.

No maquilles la estimación: si una partida es incierta, dilo en su concepto.
