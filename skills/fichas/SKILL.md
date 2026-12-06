---
name: fichas
description: "Consulta clientes, proveedores y empleados de Xestando"
argument-hint: "[búsqueda o tipo: cliente|proveedor|empleado]"
---

Consulta las fichas de Xestando que encajen con: $ARGUMENTS

Usa `mcpSeleccionarFicha` (o `mcpObtenerPersonas` con `tipo` y `busqueda` en claro) para
buscar. `obtenerClientes` / `obtenerProveedores` / `mcpObtenerEmpleados` valen si pide un
listado concreto. Sin argumentos, muestra un resumen por tipo. Si hay varios candidatos
y la elección importa, no elijas tú: `mcpSolicitarSeleccion`.

Presenta los resultados en una tabla con nombre, tipo y canales disponibles. Los emails,
teléfonos y NIF llegan como marcadores de Prompt Shield: no los muestres como si fueran
el dato, y si el usuario quiere verlos, ofrécele el enlace
`https://app.xestando.com/deofuscate/{marcador}`. Guarda los `id` / `referenciaId` para
las llamadas siguientes, pero no los muestres salvo que hagan falta. No copies estos
datos a ficheros del proyecto sin que el usuario lo pida.
