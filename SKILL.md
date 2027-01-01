---
name: rigpai-design
description: Use this skill to design interfaces and assets for RigpAI, yidam, tonpa or tsom, in production code or in throwaway prototypes and mocks. It covers the brands’ colours, type, fonts, logos and components, and how to pick between them.
user-invocable: true
---

First decide which brand the work is for. Ask if it is not clear.

- **yidam**, and the repositories made from it: read `yidam/readme.md`. It covers the voice, colours, themes, type and logo.
- **tonpa** uses the parent fonts and palette with denser spacing, an index component and its own Cuttings logo. Read `tonpa/readme.md`.
- **tsom** uses the parent fonts and palette for a manuscript and its evidence. Its Cuttings mark is Folio. Read `tsom/readme.md`.
- **RigpAI itself**, or a tool with no layer of its own: use the parent in `rigpai/`. Read `rigpai/guidelines/brand.html`
  for the brand, and `rigpai/guidelines/system.html` for the palette, type scale, space and motion. The ground is warm
  paper. Pine is for the logo and the main action, and clay is for links. Headings are in Source Serif 4, paths and code
  are in IBM Plex Mono, and the rest is in Atkinson Hyperlegible Next.

Use the Cuttings files in the relevant tool’s `assets/` folder for yidam, tonpa and tsom. RigpAI appears beside it only as a quiet line of text: "yidam, a RigpAI tool".

Run `mise run build`, then work from `dist/rigpai/design/`, `dist/yidam/design/`, `dist/tonpa/design/` or `dist/tsom/design/`.

- Load `tokens.css`. For tonpa’s index use `browse.css`. For tsom use `manuscript.css`. Both include the tokens. Use roles such as `--surface-base`, `--text-primary` and `--action-bg`, never a palette colour.
- Import components from `index.js`. Each has a usage note beside it, in `components/<group>/<Name>.prompt.md`.
- Set `data-theme="dark"` or `"light"` on `<html>` to force a mode. yidam also has `tara`, `kal` and `manny`.
- `--danger-*` marks only an action that cannot be undone.

For a mock or a prototype, copy the files you need and make a static HTML page for the user to open. For production code,
follow the rules in `AGENTS.md`. If the user gives no other guidance, ask what they want to build, then design it with them.
