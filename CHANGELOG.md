# Changelog

## 0.3.3 — 2026-12-09

- Right after installing, the Xestando tools are missing until the account is connected,
  and most installs never got that far. The `xestando` and `conectar` skills now spot it
  and walk the user through `/mcp` (or Settings → Connectors), signing in or creating a
  free account, and activating it in the same browser.

## 0.3.2 — 2026-12-09

- Google Antigravity support: `.antigravity-plugin/plugin.json` and `mcp_config.json`
  with the same hosted MCP server and the same skills. Nothing changes for Claude Code
  or Cursor.

## 0.3.1 — 2026-12-06

- `negocio-online` is now markdown only. Claude writes the site from the integration
  contract, or works on one made with the starter the user downloads from Xestando, so
  the plugin no longer ships the Node generator or the starter's HTML, CSS and JavaScript.
  The Claude plugin directory accepts those files only from verified organisations and
  refused 0.3.0 for them, which never went live.

## 0.3.0 — 2026-12-06

- Follow the hosted MCP as it is today. Since October 2026 it only accepted Prompt Shield
  placeholders in most fields, so the 0.2 skills, which sent concepts and searches in
  plain text, failed against it. The server now takes business text (concepts, quote and
  contract lines, searches, the client's name) in plain text again, while emails, phone
  numbers, tax IDs, IBANs and addresses stay as placeholders.
- Drop the text deobfuscation tool, which the server no longer offers to external
  clients.
- Invoices and expenses in batches of up to 100, with the supplier's invoice number and
  the tax base on expenses; quotes by client reference and lines.
- New skills: `contrato` (contract document with PDF form fields, template, then a
  contract clients sign and pay from a link), `cobros` (payment reminders for overdue or
  pending invoices), `cita` (prepare, schedule and close client visits) and
  `negocio-online` (storefront, services site or restaurant menu on the business's own
  domain, connected to Xestando's catalogue and checkout).

## 0.2.2 — 2026-12-02

- Quote the `argument-hint` values in the skills' front matter, so that the Claude
  plugin directory and Claude Code read them the same way. 0.2.1 was refused by the
  directory policy for that reason and never went live.

## 0.2.1 — 2026-12-02

- Declare the privacy policy (`privacyPolicyUrl`) and link support, privacy and terms
  from the README, as the Claude plugin directory requires for plugins that connect
  to a remote MCP server.
- Name the legal holder in `LICENSE`.
- Ignore macOS `.DS_Store` files.

## 0.2.0 — 2026-09-11

- Complete the plugin listing description (what Xestando is, approval flow, Prompt
  Shield) for Claude Code, Cursor and GitHub.

- Align skills with the current hosted MCP: published write fields only (no tax IDs
  or addresses), `mcpSeleccionarFicha` / `mcpSolicitarSeleccion`, Prompt Shield
  placeholders, and `searchKnowledge`.
- Replace the removed HTML-to-PDF tool with `mcpCrearPlantillaConfirmacionPush`.
- Add the `conocimiento` skill.
- Ship Cursor and Agent Plugins manifests (`plugin.json`, `.cursor-plugin/plugin.json`,
  `mcp.json`) so the same repo can be submitted to the Cursor Marketplace.

## 0.1.0 — 2026-08-13

- First release.
- Bundles the hosted Xestando MCP server (`https://api.xestando.com/mcp`, streamable
  HTTP, OAuth 2.1 with dynamic client registration).
- Skills invocable as commands: `conectar`, `factura`, `gasto`, `presupuesto`,
  `informe`, `fichas`.
- Skill `xestando`: approval flow, resolving contacts before writing, tax and date
  conventions, handling of local files and reports.
