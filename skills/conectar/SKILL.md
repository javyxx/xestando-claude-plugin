---
name: conectar
description: "Comprueba la conexión con Xestando y muestra qué puedes hacer desde aquí"
---

Comprueba el estado de la conexión con Xestando y resume lo que hay disponible:

1. Si no tienes ninguna tool del servidor `xestando`, aún no está conectado (pasa nada más
   instalar el plugin). Explica los pasos de «Si las tools no aparecen o no responden» de la
   skill `xestando`: `/mcp` → `xestando` → «Authenticate», entrar o crear la cuenta gratis
   y, si se registra con correo, activarla en ese mismo navegador. Para ahí.
2. Llama a la tool `healthCheck` del servidor MCP `xestando`.
3. Si responde, llama a `mcpObtenerPersonas` con un límite pequeño para confirmar que el
   token tiene acceso a los datos de la cuenta.
4. Si falla con 401 o no autorizado, explica al usuario que debe ejecutar `/mcp`,
   elegir el servidor `xestando` y completar el login en `oauth2.xestando.com`.
5. Si el servidor no responde, indica que el problema está en `api.xestando.com/mcp`
   y no en su configuración.

Termina con una lista corta de lo que puede pedirte desde aquí:

- Facturas y gastos, incluso a partir de PDFs y tickets del disco (`/xestando:factura`,
  `/xestando:gasto`).
- Presupuestos estimados a partir del repositorio (`/xestando:presupuesto`).
- Contratos que sus clientes firman y pagan desde un enlace (`/xestando:contrato`).
- Avisos de pago de facturas vencidas o pendientes (`/xestando:cobros`).
- Preparar, agendar y cerrar visitas (`/xestando:cita`).
- Buscar en el conocimiento de la empresa (`/xestando:conocimiento`) y consultar fichas
  (`/xestando:fichas`).
- Informes guardados como plantilla (`/xestando:informe`).
- La web de su negocio online, conectada al catálogo y al cobro de Xestando
  (`/xestando:negocio-online`).

Recuérdale que todo lo que se crea, envía o publica se aprueba antes en la app de Xestando.
