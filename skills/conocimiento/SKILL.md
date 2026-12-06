---
name: conocimiento
description: "Busca en el conocimiento y las normas de la empresa en Xestando"
argument-hint: "[consulta, o normas]"
---

Busca en el conocimiento de Xestando: $ARGUMENTS

Usa `searchKnowledge` del servidor MCP `xestando`:

- `consulta` — lo que se busca, en claro y con las palabras del usuario (hasta 500
  caracteres).
- `tipo` — `conocimiento` (por defecto) para los documentos que la empresa ha añadido al
  conocimiento desde el gestor de archivos; `normas` para sus normas e instrucciones.
- `carpeta` — acota a una carpeta si el usuario la nombra.
- `limite` — número de fragmentos.

Devuelve fragmentos en claro con el documento del que sale cada uno. Responde con lo que
digan y cita el documento; si no basta, dilo en vez de completarlo de tu cosecha. Es de
solo lectura y solo ve el conocimiento de la cuenta autenticada. Si no hay resultados,
dilo y ofrece explorar el gestor con `mcpFileStorageApi` (`list-dirs` / `list-files`).
