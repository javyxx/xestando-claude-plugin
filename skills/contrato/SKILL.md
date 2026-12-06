---
name: contrato
description: "Redacta el documento de un contrato, lo guarda como plantilla y prepara en Xestando el contrato que tus clientes firman y pagan desde un enlace"
argument-hint: "[servicio, precio y periodicidad, o ruta a un borrador]"
---

Prepara en Xestando un contrato para: $ARGUMENTS

Un contrato de Xestando es un enlace que la empresa comparte con sus clientes: el cliente
lee el documento, deja sus datos, firma y elige cómo pagar. Hay dos formatos:

- `pagina` (por defecto): una página de contratación con un formulario. Al firmar, Xestando
  genera el PDF desde la plantilla con los datos del cliente.
- `visor`: el cliente abre el PDF en el visor de Xestando, rellena los campos del propio
  documento y firma en su recuadro. La plantilla **necesita** un recuadro «Firma del
  cliente» y no admite firma cualificada.

Se hace en dos aprobaciones: primero la plantilla del documento, después el contrato.

## 1. El documento

Si el usuario ya tiene la plantilla en Xestando, pídele su nombre exacto y salta al paso 3.
Si no, redáctala:

1. Parte de lo que te dé (un borrador en el disco, un contrato anterior, un alcance). Si
   el contrato tiene implicaciones legales delicadas, dile que conviene que lo revise un
   profesional; no inventes cláusulas legales que no te hayan pedido.
2. Escribe HTML sencillo, pensado para A4, con estilos en línea y sin recursos externos.
   Es una plantilla Velocity; usa `$!{...}` para que una variable vacía no se imprima:
   - Empresa: `$!{contract.seller.name}`, `$!{contract.seller.surnames}`,
     `$!{contract.seller.taxIdentificationNumber}`, `$!{contract.seller.address}`,
     `$!{contract.seller.postCode}`, `$!{contract.seller.town}`, `$!{contract.seller.province}`.
   - Contrato: `$!{contract.description}` y la fecha de firma, `$!{fecha}`. Escribe el
     precio y la periodicidad con palabras en el propio texto.
   - Cliente, solo en formato `pagina`: `$!{model.name}`, `$!{model.surenames}` (se escribe
     así), `$!{model.nif}`, `$!{model.email}`, `$!{model.address}`, `$!{model.postCode}`,
     `$!{model.town}`, `$!{model.province}`. Su firma: `<img src="$!{model.firmDataUrl}" style="height:25mm">`.
3. En formato `visor` los datos del cliente son campos del PDF. Cada campo es un `span`:

   ```html
   <span class="AcroFormField" data-acroform-type="text" data-acroform-name="cliente.nombre"
     data-acroform-role="name" data-acroform-required="true" data-acroform-width="70mm"
     data-acroform-height="7mm" data-acroform-placeholder="Nombre">Nombre</span>
   ```

   - `data-acroform-type`: `text`, `date`, `number`, `checkbox` o `signature`.
   - `data-acroform-role` (solo texto) dice qué dato del cliente recoge, para no pedirlo
     dos veces: `name`, `surnames`, `tax-id`, `email`, `phone`, `address`, `postal-code`,
     `town`, `province`, `country` o `iban`.
   - Nombres únicos y con puntos para agrupar (`cliente.nif`, `cliente.domicilio`).
   - El recuadro de firma del cliente es obligatorio en este formato:

   ```html
   <span class="AcroFormField" data-acroform-type="signature" data-acroform-name="contrato.firma"
     data-acroform-signer="client" data-acroform-required="true" data-acroform-width="70mm"
     data-acroform-height="25mm" data-acroform-placeholder="Firma del cliente">Firma del cliente</span>
   ```

4. Enséñale el texto del contrato (no hace falta el HTML) y, cuando lo apruebe, llama a
   `mcpCrearPlantillaConfirmacionPush` con `nombre`, `descripcion` y el HTML en `contenido`.
   Muéstrale el `confirmationUrl`.

## 2. Esperar a la plantilla

La plantilla existe cuando el usuario la aprueba. Pídele que te avise y consulta la
misma tool con su `operationId`: aprobada, devuelve `plantillaId`. Sin él no sigas.

## 3. El contrato

Reúne con el usuario y enséñale antes de mandar nada:

- `descripcion`: el nombre del contrato tal como lo verá el cliente.
- `plantillaId`, o `plantilla` con el nombre exacto de una existente.
- `lineas`: `concepto`, `cantidad`, `precioUnitarioSinIva`, `descuento`, `iva` (hasta 50).
  `retencion` en porcentaje si aplica.
- `periodicidad`: `mensual` (con `diaDelMes`, de 1 a 28), `anual` o `unico`.
- `formasDePago`: `tarjeta`, `domiciliacion` (SEPA), `transferencia` o `paygold`. Si no
  las indica, el contrato ofrece las que la empresa puede cobrar hoy. Si marca una que
  no puede cobrar, la confirmación lo avisa: díselo.
- `formato` (`pagina` o `visor`) y `nivelFirma` (`basica`, `avanzada` o `cualificada`).
  `exigirEudi: true` pide al cliente identificarse con la EUDI Wallet.
- Opcionales: `enviarEmail` con `asuntoEmail` y `plantillaEmailId`, `plantillaGraciasId`,
  `emisorId` y `contadorId`. Sin emisor ni contador se usan los de por defecto.

Llama a `mcpCrearContratoConfirmacionPush` y muéstrale el `confirmationUrl`. Cuando lo
apruebe, consulta con `operationId`: devuelve `contratoUrl`, el enlace que la empresa
comparte con sus clientes, y `contratoEditorUrl`, para retocarlo en Xestando.

No digas que el contrato está publicado ni que se puede cobrar con una forma de pago
antes de que la confirmación lo diga.
