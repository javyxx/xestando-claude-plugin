---
name: cobros
description: "Pide a tus clientes el pago de facturas vencidas o pendientes por email, WhatsApp o push, con enlace de pago cuando se puede cobrar con tarjeta"
argument-hint: "[vencidas, pendientes, números de factura o cliente]"
---

Prepara en Xestando avisos de pago para: $ARGUMENTS

Usa `mcpSolicitarPagoFacturasConfirmacionPush`. Nada se envía hasta que el usuario lo
aprueba en Xestando.

1. Decide qué facturas:
   - Todas las de un estado: `estado` `vencidas` o `pendientes`, con `desde` y `hasta`
     (`yyyy-MM-dd`; por defecto, el último año).
   - Unas concretas: `facturas` con su UUID o su número de factura.
   - Por cliente: localiza antes sus facturas o su ficha (`mcpSeleccionarFicha` con
     `tipo=factura` o `tipo=cliente`) y pasa las facturas.
   - Con canal o mensaje distinto por factura: `solicitudes`, una lista de
     `{ factura, canales, mensaje }`.
2. `canales`: `email`, `whatsapp`, `push` o `todos`. Sin canales se usa el primero posible
   en ese orden. El push solo llega a clientes con acceso al portal y las notificaciones
   activadas; WhatsApp exige tenerlo conectado en la cuenta.
3. `mensaje` opcional, en claro y breve: Xestando ya pone el importe, el número de factura
   y el enlace. No metas emails ni teléfonos en claro.
4. Llama a la tool (máximo 50 facturas por llamada) y muéstrale el `confirmationUrl`. Si
   vuelven facturas en `descartadas` (ya cobradas, sin canal, número ambiguo), dile cuáles
   y por qué.

Si el cliente puede pagar con tarjeta (cobro online activo y factura en EUR o USD), el
aviso lleva el enlace de pago; si no, el importe pendiente y la cuenta bancaria de la
empresa para transferir. En los dos casos queda apuntado en el control de pagos.

Para saber cómo fue, consulta con `operationId`: devuelve el envío y el estado de cobro
de cada factura. Un aviso enviado no es un cobro: no digas que una factura está pagada
hasta que su estado lo diga.
