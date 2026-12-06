# Contrato de integración, versión 1

La plataforma habitual es `https://app.xestando.com`. Cada negocio conserva su UUID y su tenant; el cliente nunca elige el tenant ni el destinatario de un cobro.

## Preparación en Xestando

En `/shop-configuration`, guardar nombre, catálogo, métodos de pago, diseño y dominio. `customDomain` es el host exacto HTTPS autorizado para integrar el checkout; `www.ejemplo.es` y `ejemplo.es` son distintos. Solo se admite un host por negocio en esta versión. Autorizarlo no verifica propiedad ni aprovisiona hosting: el propietario aloja la web generada y configura DNS y TLS en su proveedor. No se necesita apuntar ese dominio al servidor de Xestando.

`published` debe estar activado y el negocio disponible. Los negocios existentes empiezan en borrador. `designVariant` admite `CLASSIC`, `EDITORIAL` y `COMPACT`, independiente de `templateType`. `accentColor` admite un hexadecimal de seis cifras; los botones del escaparate ajustan colores claros para legibilidad.

## Catálogo

`GET {platformOrigin}/services/public/businesses/{businessId}` es público, con CORS de lectura y sin cookies. Devuelve nombre, descripción, imágenes, `tenantId`, `templateType`, `capabilities`, `paymentMethods`, `designVariant`, `accentColor`, `customDomain`, `articles` y los datos de visita: `address`, `postCode`, `town`, `province`, `phone`, `email` y `openingHours`.

`openingHours` es una lista ordenada de franjas `{ weekday, from, to }`: `weekday` va de 1 (lunes) a 7 (domingo) y las horas son `HH:mm`. Un día con horario partido tiene dos franjas y un día cerrado, ninguna; si `to` es anterior a `from`, cierra al día siguiente (de 20:00 a 02:00). Llega vacía si el negocio no ha puesto horario: no mostrar uno supuesto. `phone` y `email` son los que el negocio ha querido publicar, o `null`.

Un artículo contiene `id`, `name`, `description`, `details`, `price`, `photoUrl`, `category`, `deliveryTerm` y `options`. Cada opción tiene `description`, `required` y `elements: [{description, price}]`; el precio del elemento se suma al del artículo. `price` se expresa en euros en este recorrido. No hay disponibilidad de stock publicada: no inventar unidades ni afirmar disponibilidad real. En servicios con `QUOTES` y sin `ORDERS`, mostrar «Presupuesto a medida» y ocultar importes orientativos.

## SDK y checkout

Cargar `{platformOrigin}/assets/xestando-storefront.js` y usar:

```javascript
const shop = await XestandoStorefront.getCatalog({ businessId, platformOrigin });
const checkout = XestandoStorefront.mount({
  container: '#checkout',
  businessId,
  platformOrigin,
  onStateChange(state) { /* ready, locked, editing */ },
  onCompleted(result) { /* id, total, currency, paymentStatus, status */ }
});
checkout.setCart([{ articleId, quantity: 1, options: [{ option: 'Tamaño', element: 'Grande' }] }]);
// checkout.destroy() elimina el iframe y su listener.
```

`mount` admite además `table`: la mesa del local desde la que se pide, como texto o número de hasta 40 caracteres en una línea. Con ella el checkout muestra la mesa, no pregunta la forma de entrega y el pedido llega al negocio con `tableLabel` y entrega `ONSITE`. Pasar solo mesas que existan en el local: la etiqueta llega en la dirección del QR y cualquiera puede escribirla.

Los nombres de `option` y `element` son siempre los publicados, aunque la web los muestre traducidos: el checkout los compara con el catálogo.

Usar los nombres exactos de las opciones publicadas, una selección por opción y todas las obligatorias. Cantidades enteras de 1 a 99, hasta 100 líneas y 20 opciones por línea. Servicios y citas llevan cantidad 1; citas admiten una sola selección. El SDK no recibe ni envía precios al checkout. La API recalcula importes y comprueba la pertenencia de cada artículo al negocio.

El iframe abre `/negocio/{businessId}/checkout?parentOrigin={origenExacto}`. Solo esa ruta permite ancestros HTTPS. Tras consultar el negocio, valida el origen configurado y comunica `ready`; el SDK envía la selección y recibe `cart-accepted` o `cart-error`. Ambos extremos verifican `event.origin`, `event.source`, `protocol: 'xestando.storefront.v1'` y `businessId`. Nunca usar `postMessage('*')`. No cambiar el carrito durante `locked`; `editing` permite volver a editar tras un error o al volver del paso de tarjeta.

El formulario y las llamadas de pedido se ejecutan en el origen de Xestando sin la sesión de gestión. La web externa solo necesita CORS para leer el catálogo. La API de pedidos no habilita CORS de escritura para dominios de clientes. En desarrollo, el checkout admite padres HTTP en `localhost`/`127.0.0.1` cuando la compilación de Angular no es de producción.

La alternativa abre `/negocio/{businessId}#cart={JSONCodificado}` (con `?mesa=` delante del fragmento si hay mesa) y restaura la selección con el catálogo actual. El fragmento contiene únicamente artículos, cantidades y opciones; nunca contacto ni secretos de Stripe. Ofrece este enlace aunque falle la carga del iframe.

## Pedidos y pagos

El checkout llama a `POST /services/public/businesses/{businessId}/requests`, con `customerName`, email o teléfono, dirección según entrega, notas, `requestedAt` cuando proceda, método de pago, líneas y `tableLabel` si se pide desde una mesa. Las citas siguen siendo solicitudes hasta que el negocio las confirme.

`ONLINE_CARD` solo se ofrece si la cuenta Stripe Connect del negocio puede cobrar. Tras crear el pedido, Xestando confirma la tarjeta con Stripe.js y sincroniza el resultado con su servidor. Los pedidos de tarjeta pendientes no se muestran como pedidos cobrados. Si el negocio cancela uno cobrado, el backend tramita su devolución. No hay emisión automática de factura ni reserva/descuento de stock en este flujo.

`completed` indica que el recorrido terminó: comprobar `paymentStatus === 'PAID'` para mostrar «Pagado». Para otros métodos, mostrar «Solicitud recibida» o «Pedido recibido». Este mensaje es una ayuda para la interfaz del navegador; no es una prueba para entregar productos. Consultar el estado desde Xestando para operaciones de negocio. No iniciar pagos reales para validar el diseño.

La tarjeta actual no añade Apple Pay/Google Pay. Un iframe no evita las condiciones de los wallets. Si se incorporan, revisar [registro de dominios de Stripe](https://docs.stripe.com/payments/payment-methods/pmd-registration) y [Express Checkout](https://docs.stripe.com/elements/express-checkout-element): pueden requerir registrar dominio superior y dominio del frame, incluida la cuenta Connect correspondiente.

## Estructura de la web

`store-config.json` guarda `businessId`, `platformOrigin`, `customDomain`, `name`, `designVariant`, `languages` (el primero es el idioma del catálogo) y, si el local tiene mesas, `tables` (lista de etiquetas de hasta 40 caracteres en una línea, sin repetir; como mucho 300). Se puede editar a mano para añadir un idioma o una mesa. Valida al leerlo que `platformOrigin` sea un origen HTTPS (o `localhost` en desarrollo) y que la mesa de `?mesa=` esté en `tables`.

```json
{
  "businessId": "UUID-DEL-NEGOCIO",
  "platformOrigin": "https://app.xestando.com",
  "customDomain": "carta.ejemplo.es",
  "name": "Mi restaurante",
  "designVariant": "EDITORIAL",
  "languages": ["es", "en", "fr"],
  "tables": ["1", "2", "Terraza 1"]
}
```

`translations/<idioma>.json` tiene dos apartados con el texto original como clave:

```json
{
  "interface": { "Tu selección": "Your order", "Mesa {mesa}": "Table {mesa}" },
  "catalog": { "Pulpo á feira": "Galician-style octopus" }
}
```

Los textos que escribe la web pasan por una función `t('…')` con el texto literal en el idioma del catálogo, o por un atributo `data-t` en el HTML, para que sea fácil reunirlos al traducir. Los textos del catálogo pasan por `c(…)`, que devuelve el original cuando falta la traducción. Los huecos se escriben entre llaves (`t('Mesa {mesa}', { mesa })`). Los nombres que se envían al checkout son siempre los originales, aunque la web los muestre traducidos.

Una web hecha con la web de partida que el usuario descarga desde `/shop-configuration` sigue esta misma estructura: `index.html`, `storefront.js` y `storefront.css` (catálogo, selección, checkout, mesa, horario, contacto y JSON-LD), `i18n.js`, `voice.js`, `qr.js` y `mesas.html` con `mesas.js`.
