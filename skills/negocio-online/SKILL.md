---
name: negocio-online
description: "Crea o personaliza la web de una tienda, un negocio de servicios o la carta de un restaurante en su propio dominio, conectada al catálogo, los pedidos y el cobro de Xestando, con carta en la mesa por QR, traducción y pedido por voz"
argument-hint: "[tipo de negocio, dominio y diseño]"
---

Crea una web cuyo diseño pueda cambiar libremente mientras Xestando conserva el catálogo, el cálculo del pedido y el cobro. El resultado es una carpeta estática (HTML, CSS y JavaScript, sin compilación) que el usuario aloja en el proveedor que elija.

Necesitas el UUID del negocio y el dominio exacto de la web. Pídeselos al usuario o tómalos de su configuración de Negocio online; no inventes identificadores, productos, precios, credenciales ni capacidades. Puedes escribir el proyecto sin acceso a una cuenta; si falta un dato para conectarlo, dilo. La publicación en Xestando, el alta de productos, el dominio y la activación de cobros se hacen desde su interfaz autenticada.

Consulta [references/integration.md](references/integration.md) para el contrato, los estados de pago y los límites de esta versión. No necesita el servidor MCP: la web lee el catálogo público y el checkout vive en Xestando.

## Punto de partida

- Si el usuario ya tiene una web hecha con la web de partida de Xestando (la descarga él mismo desde `/shop-configuration`, botón «Descargar skill»), trabaja sobre esa carpeta y conserva lo que haya cambiado.
- Si no, escribe tú la web en una carpeta nueva que elija el usuario; no sobrescribas una que ya tenga trabajo. Lee primero el catálogo real del negocio con `GET {platformOrigin}/services/public/businesses/{businessId}` (es público y no lleva credenciales) para saber qué artículos, opciones, métodos de pago y datos de visita hay. Carga el SDK desde `{platformOrigin}/assets/xestando-storefront.js`; no lo copies ni lo reescribas.
- `platformOrigin` es `https://app.xestando.com`. Durante el desarrollo puede ser `http://localhost:4200`.

Guarda la configuración en `store-config.json` (formato en la referencia) para que cambiar de idioma, de mesas o de diseño no obligue a tocar el código.

Ofrece tres composiciones independientes del sector: `CLASSIC` (portada y catálogo con carrito lateral), `EDITORIAL` (presentación e imagen divididas, catálogo amplio) y `COMPACT` (presentación lateral y listado). Si ya hay una preferencia, aplícala. Adapta estructura, tipografía y espaciado a la marca; mantén la adaptación a móvil y la navegación por teclado. Si el proyecto del usuario ya usa un framework, intégrala en él.

## Carta en la mesa con QR, en su idioma

En un restaurante, o en cualquier local con mesas, pregunta cuántas mesas hay y cómo se llaman las que tienen nombre («Terraza 1», «Barra»); no las inventes. Van en `tables` de `store-config.json`, y la web solo acepta esas.

Añade una hoja para imprimir, `mesas.html`: un cartel por mesa con su código QR, que lleva a `https://dominio/?mesa=4`. No la enlaces desde la carta y márcala `noindex`. Los códigos apuntan siempre al dominio publicado, así que se imprimen cuando la web ya está en él. Genera los QR en la propia página, con una librería que ya tenga el proyecto o que el usuario acepte añadir; no dependas de un servicio externo de imágenes. Quien escanea ve la carta con su mesa arriba, y su pedido llega a Xestando con esa mesa (`mount({ table })`), sin preguntarle cómo quiere recibirlo.

`languages` lista los idiomas: el primero es aquel en que el negocio escribe su catálogo (por defecto `es`) y los demás, a los que se traduce. La web elige sola el del navegador del visitante si está entre ellos (o el de `?lang=`, o el que eligió la última vez) y deja cambiarlo. **La traducción la haces tú**, y queda guardada en la web: funciona en cualquier móvil, sin depender del navegador ni de un servicio externo.

1. Con el negocio publicado, lee el catálogo y escribe `translations/<idioma>.json` con dos apartados: `interface` (los textos de la web) y `catalog` (platos, descripciones, categorías, opciones y elementos). La clave es el texto original y el valor, su traducción.
2. Traduce como lo haría una carta de ese país: nombra el plato y explícalo si hace falta («Pulpo á feira» → «Galician-style octopus»). No traduzcas el nombre del negocio ni cambies las claves, los huecos entre llaves (`{mesa}`) o los precios.
3. Cuando el negocio cambie la carta, vuelve a leerla: conserva lo traducido, añade lo nuevo y retira lo que ya no exista. Un texto sin traducir se enseña en el original; dilo si dejas alguno.

No añadas alérgenos, ingredientes ni disponibilidad que el catálogo no publique: en una carta, un dato inventado es un riesgo para quien la lee. El formulario de datos y pago es el de Xestando y hoy se muestra en español.

## Voz

Si el usuario lo quiere, la web puede leer la carta en alto y dejar pedir hablando con las API del propio navegador (`speechSynthesis` y `SpeechRecognition`). Muestra los botones solo donde el navegador las tenga, y lee y escucha en el idioma en que se está viendo la carta.

El pedido por voz reconoce platos por su nombre y cantidades («dos croquetas de jamón y un pulpo»). Nunca añade nada por su cuenta: enseña lo entendido, lo dice en alto y espera a que el cliente lo confirme; si la frase nombra un plato a medias, pregunta cuál. Los platos con opciones obligatorias se terminan de elegir en la carta. El micrófono exige HTTPS y un toque del visitante, y en algunos navegadores el reconocimiento lo procesa el servicio del fabricante: no prometas que el audio no sale del móvil.

## Horario, contacto y buscadores

El catálogo trae el horario (`openingHours`), el teléfono y el correo públicos y la dirección del negocio. Enséñalos en el pie y publícalos como datos estructurados de schema.org (JSON-LD). Usa solo lo que venga: sin horario no se inventa uno.

## Catálogo y checkout

Para el checkout, usa `XestandoStorefront.mount()` y `setCart()` con identificadores, cantidades y opciones reales. El formulario de contacto y pago vive en el iframe de Xestando, con `allow="payment"`, y ofrece siempre un enlace alternativo que conserva la selección en otra pestaña. No insertes tokens OAuth, claves secretas, datos personales ni secretos de pago en el HTML, en parámetros de URL o en mensajes al padre. El SDK comprueba origen, ventana, protocolo y negocio.

La selección se bloquea al enviar el pedido. `onCompleted` actualiza la interfaz; solo la confirmación del servidor y los webhooks acreditan el cobro. Una transferencia o una solicitud recibida no equivalen a un pago. No prometas factura automática, descuento de stock ni cita confirmada: el recorrido actual registra pedidos y solicitudes, y cobra con tarjeta cuando la cuenta lo permite.

Comprueba la web con un catálogo de ejemplo aislado o con lecturas del negocio publicado, en los tres diseños y con anchura de móvil. Prueba opciones obligatorias, cantidades, carrito vacío, un dominio incorrecto y el enlace alternativo. Con mesas e idiomas, abre `?mesa=1`, una mesa que no exista y `?lang=` con cada idioma, y revisa `mesas.html` antes de imprimir. Para pruebas de pago usa solo una cuenta de Stripe en modo de prueba autorizada. Si faltan DNS, TLS, cuenta de cobros o despliegue, entrega la web y di exactamente qué queda pendiente; no anuncies que ya está publicada.
