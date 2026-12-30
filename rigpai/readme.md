# RigpAI design system

The parent system. Its tools inherit from it. Built from [rigpai/design](https://github.com/rigpai/design), whose README
explains the layers.

> **Temporary values.** The colours and fonts are plain and neutral until a brand direction is chosen.

- Load `tokens.css`, and use the roles in `tokens/semantic.css`. Do not use a palette colour from `tokens/colors.css` directly.
- Import components from `index.js`. Each has a usage note beside it, in `components/<group>/<Name>.prompt.md`. The page that
  uses them provides React.
- Dark mode follows the reader's system. `data-theme="dark"` or `data-theme="light"` on `<html>` forces one.
- `--danger-*` marks only an action that cannot be undone. `--run-*` reports only the outcome of a run.
- `tokens.json` has every token's final value, for tools that cannot read CSS.
