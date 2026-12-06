---
name: negocio-online
description: "Genera o personaliza la web de una tienda, un negocio de servicios o la carta de un restaurante en su propio dominio, conectada al catálogo, los pedidos y el cobro de Xestando, con carta en la mesa por QR, traducción y pedido por voz"
argument-hint: "[tipo de negocio, dominio y diseño]"
---

Crea una web cuyo diseño pueda cambiar libremente mientras Xestando conserva el catálogo, el cálculo del pedido y el cobro. El resultado es una carpeta estática que se puede alojar en el proveedor elegido por el usuario.

Necesitas el UUID del negocio y el dominio exacto de la web. Obténlos del usuario o de su configuración de Negocio online; no inventes identificadores, productos, precios, credenciales ni capacidades. Puedes generar el proyecto sin acceso a una cuenta; describe el dato que falta si no puedes conectarlo todavía. La publicación en Xestando, el alta de productos, el dominio y la activación de cobros se gestionan desde su interfaz autenticada.

Consulta [references/integration.md](references/integration.md) para el contrato, los estados de pago y los límites de la primera versión. No necesita el servidor MCP: la web lee el catálogo público y el checkout vive en Xestando.

Puedes generar una base funcional con Node 20 o posterior, sin dependencias:

```bash
node scripts/generate-store.mjs --business-id UUID --domain tienda.ejemplo.es --name "Mi negocio" --design EDITORIAL --output /ruta/mi-tienda
```

Resuelve el script y los assets respecto a la carpeta de este skill. `--platform-origin` permite usar otro despliegue o `http://localhost:4200` durante el desarrollo. El generador rechaza carpetas existentes; conserva el trabajo del usuario y edita el proyecto generado para cambios posteriores.

Ofrece tres composiciones independientes del sector: `CLASSIC` (portada y catálogo con carrito lateral), `EDITORIAL` (presentación e imagen divididas, catálogo amplio), `COMPACT` (presentación lateral y listado). Si ya hay una preferencia, aplícala. Cambia estructura, tipografía y espaciado según la marca; conserva la adaptación a móvil y la navegación por teclado. Reutiliza los componentes del starter o reemplázalos por el framework del proyecto existente cuando ayude al resultado.

## Carta en la mesa con QR, en su idioma

Para un restaurante (o cualquier local con mesas), genera la web con sus mesas y los idiomas de sus clientes:

```bash
node scripts/generate-store.mjs --business-id UUID --domain carta.ejemplo.es --name "Mi restaurante" --tables 12 --languages en,fr,de --output /ruta/mi-carta
```

`--tables` numera las mesas del 1 al número indicado y `--table-labels "Terraza 1,Barra"` añade las que tienen nombre. Pregunta cuántas mesas hay; no las inventes. `mesas.html` es la hoja para imprimir: un cartel por mesa con su código QR, que lleva a `https://dominio/?mesa=4`. Los códigos apuntan siempre al dominio publicado, así que se imprimen cuando la web ya está en él. Quien escanea ve la carta con su mesa arriba y su pedido llega a Xestando con esa mesa, sin preguntarle cómo quiere recibirlo. La web solo acepta las mesas de `store-config.json`.

`--languages` son los idiomas a los que se traduce; `--source-language` (por defecto `es`) es el idioma en que el negocio escribe su catálogo. La web elige sola el del navegador del visitante si está entre ellos, y deja cambiarlo. **La traducción la haces tú**, y queda guardada en la web: funciona en cualquier móvil, sin depender del navegador ni de un servicio externo.

1. Con el negocio publicado, ejecuta `node scripts/prepare-translations.mjs --project /ruta/mi-carta`. Deja en `translations/<idioma>.json` todo lo que hay que traducir: `interface` (los textos de la web) y `catalog` (platos, descripciones, categorías y opciones), con el texto original como clave y `null` como valor pendiente.
2. Sustituye cada `null` por su traducción. Traduce como lo haría una carta de ese país: nombra el plato y explícalo si hace falta («Pulpo á feira» → «Galician-style octopus»). No traduzcas el nombre del negocio ni cambies las claves, los huecos entre llaves (`{mesa}`) o los precios.
3. Vuelve a ejecutar el script cuando el negocio cambie la carta: conserva lo traducido, añade lo nuevo como pendiente y retira lo que ya no existe. Un texto sin traducir se enseña en el original; dilo si dejas alguno.

No añadas alérgenos, ingredientes ni disponibilidad que el catálogo no publique: en una carta, un dato inventado es un riesgo para quien la lee. El formulario de datos y pago es el de Xestando y hoy se muestra en español.

## Voz

La web de partida lee la carta en alto y deja pedir hablando, con las API del propio navegador (`speechSynthesis` y `SpeechRecognition`, en `voice.js`). Los botones solo aparecen donde el navegador las tiene. Se lee y se escucha en el idioma en que se está viendo la carta.

El pedido por voz reconoce platos por su nombre y cantidades («dos croquetas de jamón y un pulpo»). Nunca añade nada por su cuenta: enseña lo entendido, lo dice en alto y espera a que el cliente lo confirme; si la frase nombra un plato a medias, pregunta cuál. Los platos con opciones obligatorias se terminan de elegir en la carta. Conserva este comportamiento si cambias el diseño. El micrófono exige HTTPS y un toque del visitante, y en algunos navegadores el reconocimiento lo procesa el servicio del fabricante: no prometas que el audio no sale del móvil.

## Horario, contacto y buscadores

El catálogo trae el horario (`openingHours`), el teléfono y el correo públicos y la dirección del negocio. La web de partida los enseña en el pie y los publica como datos estructurados de schema.org (JSON-LD). Usa solo lo que venga: sin horario no se inventa uno.

## Catálogo y checkout

El catálogo viene de la API pública. Para el checkout, usa `XestandoStorefront.mount()` y `setCart()` con identificadores, cantidades y opciones reales. El formulario de contacto y pago vive en el iframe de Xestando, con `allow="payment"` y un enlace alternativo que conserva la selección en otra pestaña. No insertes tokens OAuth, claves secretas, datos personales ni secretos de pago en HTML, parámetros de URL o mensajes al padre. El SDK comprueba origen, ventana, protocolo y negocio.

La selección se bloquea al enviar el pedido. `onCompleted` actualiza la interfaz; solo la confirmación del servidor y los webhooks acreditan el cobro. Una transferencia o una solicitud recibida no equivalen a un pago. No prometas factura automática, descuento de stock ni cita confirmada: el recorrido actual registra pedidos y solicitudes, y cobra tarjeta cuando la cuenta lo permite.

Comprueba la web con un catálogo de ejemplo aislado o con lecturas del negocio publicado, los tres diseños y una anchura de móvil. Prueba opciones obligatorias, cantidades, carrito vacío, un dominio incorrecto y el enlace alternativo. Con mesas e idiomas, abre `?mesa=1`, una mesa que no exista y `?lang=` con cada idioma, y revisa `mesas.html` antes de imprimir. Para pruebas de pago utiliza exclusivamente una cuenta Stripe de test autorizada. Si faltan DNS, TLS, cuenta de cobros o despliegue, entrega la web y especifica exactamente qué queda pendiente; no anuncies que ya está publicada.
