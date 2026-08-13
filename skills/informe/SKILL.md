---
description: Genera un informe en PDF y lo guarda en Xestando
argument-hint: [tema del informe]
---

Genera un informe en PDF dentro de Xestando sobre: $ARGUMENTS

Pasos:

1. Reúne los datos con las tools de lectura que hagan falta (`mcpObtenerPersonas`,
   `obtenerClientes`, `obtenerProveedores`, `mcpObtenerEmpleados`, `mcpFileStorageApi`)
   y, si el informe trata del proyecto en el que estás, con lo que haya en el repositorio.
2. Escribe el informe en HTML autocontenido: estilos en línea, sin fuentes ni imágenes
   externas, pensado para imprimirse en A4 y en el idioma del usuario.
3. Enséñale un resumen de lo que vas a incluir antes de mandarlo.
4. Llama a `mcpCrearInformePdfDesdeHtml` y muéstrale el `confirmationUrl`.

Tras la aprobación, el PDF queda en «Recibido de la IA» dentro de Xestando.
