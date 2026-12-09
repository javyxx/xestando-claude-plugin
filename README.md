# Xestando for Claude Code, Cursor and Antigravity

Connect Claude Code, Cursor and Google Antigravity to [Xestando](https://xestando.com), the Spanish
business suite for freelancers, small companies and their advisors: VERI*FACTU
invoicing, expenses, quotes, contracts, payment reminders, contacts, calendar and client
visits, email, file storage, company knowledge and HTML templates.

**The AI proposes, you decide.** Every write goes through Xestando's approval flow: the
hosted MCP creates a pending task, sends a push to your Xestando app, and nothing is
saved until you review and approve it there. Prompt Shield keeps tax IDs, emails,
phones, IBANs and addresses out of the model. See
[xestando.com/ia-conectada](https://xestando.com/ia-conectada/).

## Install

### Claude Code

```
/plugin marketplace add javyxx/xestando-claude-plugin
/plugin install xestando@xestando
```

Then run `/mcp`, pick `xestando` and choose **Authenticate**. Sign in, or create a free
account on the page that opens; if you sign up with email, open the activation link in
the same browser and sign in there to finish connecting.

### Cursor

When the plugin is listed in the [Cursor Marketplace](https://cursor.com/marketplace),
install **Xestando** from Customize. Until then, add the GitHub repo as a plugin
source (`/add-plugin https://github.com/javyxx/xestando-claude-plugin`) or load it
from `~/.cursor/plugins/local/xestando`.

### Antigravity

When the plugin is listed in the Antigravity Marketplace, install **Xestando** from
Customizations. Until then, clone this repository and run
`agy plugin install <path-to-clone>`. Open `/plugin`, expand **xestando** and choose
**Sign in**. Antigravity reads `.antigravity-plugin/plugin.json` and `mcp_config.json`;
the warnings `agy plugin validate --strict` gives about `.mcp.json`, `mcp.json` and the
root `plugin.json` are expected, since those files belong to Claude Code and Cursor.

Authentication is OAuth 2.1 with PKCE against `oauth2.xestando.com`; the client
registers itself dynamically, so there are no tokens or secrets to paste or store in
the repository. You need a Xestando account.

## What you get

Skills you can also invoke as slash commands, a skill that teaches the approval flow
and Spanish invoicing conventions, and Xestando's hosted MCP server
(`https://api.xestando.com/mcp`).

| Command | What it does |
| --- | --- |
| `/xestando:conectar` | Checks the connection and lists what you can ask for |
| `/xestando:factura` | Prepares an invoice from a description or a file on disk |
| `/xestando:gasto` | Turns PDFs, tickets or spreadsheets on disk into expenses |
| `/xestando:presupuesto` | Prepares a quote, optionally estimated from the repo you are in |
| `/xestando:informe` | Writes an HTML report and saves it as a template in Xestando |
| `/xestando:fichas` | Looks up clients, providers and employees |
| `/xestando:conocimiento` | Searches company knowledge and norms in Xestando |
| `/xestando:contrato` | Drafts the contract document, saves it as a template and prepares a contract your clients sign and pay from a link |
| `/xestando:cobros` | Asks clients to pay overdue or pending invoices by email, WhatsApp or push |
| `/xestando:cita` | Prepares a client meeting, schedules it, or closes a visit from what you tell it |
| `/xestando:negocio-online` | Generates a storefront, services site or restaurant menu on your own domain, connected to Xestando's catalogue and checkout |

The MCP server also exposes tools for contacts, email and email campaigns, social posts,
letting the user pick a record by push, file storage and requesting information from a
person by push or WhatsApp. The agent picks them as needed.

## Data and safety

- **Nothing is written without your approval.** Write tools return a `confirmationUrl`
  and a task; the operation only runs after you approve it in Xestando, and it expires
  if you don't.
- **Write tools only send published fields.** Business text (invoice concepts, quote
  lines, contract terms, searches) goes in plain text; emails, phone numbers, tax IDs,
  IBANs and addresses are only accepted as Prompt Shield placeholders or as references
  to existing records. Health data, credentials and card numbers stay in Xestando; the
  agent does not ask for them.
- **Prompt Shield** replaces emails, phone numbers, tax IDs, IBANs and addresses with
  placeholders before results reach the model; real values are restored server-side only
  inside an approved operation.
- **Read tools** (clients, providers, employees, file listings, knowledge search, meeting
  preparation) return data from your own account to the model in the conversation, as
  any MCP tool does. Knowledge search and meeting preparation answer in plain text.
- **Local files stay local** unless you ask for them: the commands that read invoices or
  tickets from disk send only the published fields of the resulting accounting entry.
- The plugin ships no scripts, binaries or hooks: manifests, an MCP endpoint and
  markdown skills. For `negocio-online`, Claude writes the site in the folder you
  choose; it reads Xestando's public catalogue and embeds Xestando's checkout, and holds
  no tokens or keys.

## En español

Este plugin conecta Claude Code, Cursor y Antigravity con tu cuenta de Xestando. En Claude Code
instálalo con `/plugin marketplace add javyxx/xestando-claude-plugin` y
`/plugin install xestando@xestando`. En Antigravity, con `agy plugin install` sobre una copia del repositorio
mientras no esté en su marketplace. En Cursor, desde el marketplace o añadiendo el
repositorio. Ejecuta `/mcp` y entra con tu cuenta.

Sirve para lo que ya haces en Xestando, pero desde el terminal y con los ficheros del
disco a mano: registrar la carpeta de facturas del trimestre como gastos, emitir una
factura a partir de un parte de horas, presupuestar una feature leyendo el repositorio,
redactar un contrato que tus clientes firman y pagan desde un enlace, reclamar las
facturas vencidas, preparar una visita, consultar el conocimiento de la empresa o crear
la web de tu negocio online conectada al cobro de Xestando.

Ninguna tool guarda nada por su cuenta. Todas preparan la operación, te mandan una
notificación push y esperan a que la apruebes en la app. Si no la apruebas, caduca.

## Support

- Product: [xestando.com](https://xestando.com)
- How connected AI works: [xestando.com/ia-conectada](https://xestando.com/ia-conectada/)
- App: [app.xestando.com](https://app.xestando.com)
- Help and contact: [xestando.com/support](https://xestando.com/support/) · info@xestando.com
- Privacy policy: [xestando.com/privacidad](https://xestando.com/privacidad/)
- Terms: [xestando.com/terminos](https://xestando.com/terminos/)

## License

MIT for the plugin contents (see `LICENSE`). The Xestando service itself is governed by
its own terms.
