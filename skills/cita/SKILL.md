---
name: cita
description: "Prepara una reunión o visita con lo que debe el cliente, sus presupuestos y notas, la agenda en el calendario o la cierra a partir de lo que cuentes al salir"
argument-hint: "[preparar, agendar o cerrar, y con quién]"
---

Ayuda con una cita de la agenda de Xestando: $ARGUMENTS

## Preparar

`mcpPrepararCita` reúne con quién es, cuándo y dónde, cómo llegar, lo que debe el cliente
(facturas vencidas y pendientes), sus presupuestos vigentes, las notas de visitas
anteriores y los avisos importantes, cada uno con su origen. Sin `citaId` prepara la
próxima cita de los próximos 14 días. Responde en claro.

Resume lo que importa para esa reunión: primero los avisos y lo pendiente de cobro. Si el
usuario va a escucharlo, lee `resumenHablado` tal cual. Es solo lectura.

## Agendar

`mcpCrearEventoCalendarioConfirmacionPush` con `nombre`, `fechaInicio` en ISO-8601
(`2026-07-15T10:00`), `fechaFin` opcional (sin ella dura una hora) y `descripcion`.

- Para ligarla a un cliente, su `referenciaId` (de `mcpObtenerPersonas`) en `clienteId`:
  la cita toma su dirección y luego se puede preparar con sus datos.
- Para encargarla a un empleado, su `referenciaId` (de `mcpObtenerEmpleados`) en
  `empleadoId`.
- Si el usuario no da hora, pregúntala; no la supongas.

Muéstrale el `confirmationUrl`: la cita existe cuando la aprueba.

## Cerrar una visita

Al salir de una visita, pasa a `mcpCerrarVisita` en `dictado` lo que cuente el usuario con
sus palabras, sin resumirlo ni ordenarlo. Sin `citaId` toma la última cita que empezó en
las últimas horas. Guarda el acta y los kilómetros si los menciona, y deja pendientes de
aprobación la siguiente cita, los recordatorios, el correo de seguimiento y un
presupuesto si se habló de un trabajo con precio.

Después dile que el acta ha quedado guardada y que tiene cosas pendientes de aprobar en
Xestando.
