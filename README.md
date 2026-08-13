# Xestando for Claude Code

Run your business from the terminal. This plugin connects Claude Code to
[Xestando](https://xestando.com), the business suite for Spanish freelancers and small
companies: invoices, expenses, quotes, contacts, calendar, email, file storage and PDF
reports.

**The AI proposes, you decide.** Every write goes through Xestando's approval flow: the
tool creates a pending task, sends a push notification to your Xestando app, and nothing
is saved until you review and approve it there. See
[xestando.com/ia-conectada](https://xestando.com/ia-conectada/).

## Install

```
/plugin marketplace add javyxx/xestando-claude-plugin
/plugin install xestando@xestando
```

Then run `/mcp`, pick `xestando` and sign in. Authentication is OAuth 2.1 with PKCE
against `oauth2.xestando.com`; the client registers itself dynamically, so there are no
tokens or secrets to paste or store in the repository. You need a Xestando account.

## What you get

Six skills you can also invoke as slash commands, a skill that teaches Claude the
approval flow and Spanish invoicing conventions, and Xestando's hosted MCP server
(`https://api.xestando.com/mcp`).

| Command | What it does |
| --- | --- |
| `/xestando:conectar` | Checks the connection and lists what you can ask for |
| `/xestando:factura` | Prepares an invoice from a description or a file on disk |
| `/xestando:gasto` | Turns PDFs, tickets or spreadsheets on disk into expenses |
| `/xestando:presupuesto` | Prepares a quote, optionally estimated from the repo you are in |
| `/xestando:informe` | Generates an HTML report and files it as a PDF in Xestando |
| `/xestando:fichas` | Looks up clients, providers and employees |

The MCP server also exposes tools for contacts, calendar events, email and email
campaigns, LinkedIn posts, templates, file storage and requesting information from a
person by push or WhatsApp. Claude picks them as needed.

## Data and safety

- **Nothing is written without your approval.** Write tools return a `confirmationUrl`
  and a task; the operation only runs after you approve it in Xestando, and it expires
  if you don't.
- **Prompt Shield** redacts emails, phone numbers, tax IDs and IBANs before context
  reaches the model; real values are restored server-side only after authorization.
- **Read tools** (clients, providers, employees, file listings) return data from your own
  account to the model in the conversation, as any MCP tool does.
- **Local files stay local** unless you ask for them: the commands that read invoices or
  tickets from disk send only the fields of the resulting accounting entry.
- The plugin ships no binaries, no hooks and no scripts — a manifest, an MCP endpoint
  and seven markdown skills.

## En español

Este plugin conecta Claude Code con tu cuenta de Xestando. Instálalo con
`/plugin marketplace add javyxx/xestando-claude-plugin` y `/plugin install xestando@xestando`,
ejecuta `/mcp` y entra con tu cuenta.

Sirve para lo que ya haces en Xestando, pero desde el terminal y con los ficheros del
disco a mano: registrar la carpeta de facturas del trimestre como gastos, emitir una
factura a partir de un parte de horas, presupuestar una feature leyendo el repositorio,
o sacar un informe en PDF.

Ninguna tool guarda nada por su cuenta. Todas preparan la operación, te mandan una
notificación push y esperan a que la apruebes en la app. Si no la apruebas, caduca.

## Support

- Product: [xestando.com](https://xestando.com)
- How connected AI works: [xestando.com/ia-conectada](https://xestando.com/ia-conectada/)
- App: [app.xestando.com](https://app.xestando.com)

## License

MIT for the plugin contents (see `LICENSE`). The Xestando service itself is governed by
its own terms.
