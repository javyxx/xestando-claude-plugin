---
description: Consulta clientes, proveedores y empleados de Xestando
argument-hint: [búsqueda o tipo: cliente|proveedor|empleado]
---

Consulta las fichas de Xestando que encajen con: $ARGUMENTS

Usa `mcpObtenerPersonas` con el `tipo` y la `busqueda` que correspondan (o
`obtenerClientes` / `obtenerProveedores` / `mcpObtenerEmpleados` si el usuario pide un
listado concreto). Sin argumentos, muestra un resumen por tipo.

Presenta los resultados en una tabla con nombre, tipo, email y teléfono. Guarda los
`referenciaId` para usarlos en llamadas posteriores, pero no los muestres salvo que hagan
falta. No copies estos datos a ficheros del proyecto sin que el usuario lo pida.
