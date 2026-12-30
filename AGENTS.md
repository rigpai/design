# Working rules

1. Ask the owner before you publish a release or a package, change a GitHub setting, or update the claude.ai artifact.
2. Never create or fork `rigpai/yidam`, `rigpai/homebrew-tap`, `goedelsoup/yidam` or `goedelsoup/homebrew-tap`. It would block
   a transfer, or destroy GitHub's redirects.
3. The owner chose the brand direction: a circle and a square, pine, and serif headings. Ask before you change it, and show
   options.
4. Everything here is public. Put no private value in git.
5. The parent, `rigpai/`, never refers to a tool. Its components use only its own roles.
6. A tool may give a role its own value and add roles. It may not rename one, remove one, or change what it means.
   `--danger-*` always marks an action that cannot be undone.
7. Never name a brand token `--rigpa-*` or `--rigpai-*`. In yidam, `--rigpa-*` means settled understanding. Use `--brand-*`.
8. yidam must look the same unless a change to yidam is the point. Do not fix its design in passing. List the problem in
   `README.md`.
9. CSS is the source of the tokens. `tokens.json`, `index.js` in a bundle, and everything in `dist/` are generated.
10. Logo files are generated. Change `scripts/mark-generate.mjs`, never the files.
11. Do not use religious images or symbols, and keep clear of the logos of Rigpa, the Buddhist organization, and Rigpa.AI, the
    chip company.
12. No bundle loads a remote file. A font needs an open license, which stays beside its files.
13. Write references to yidam's issues as `goedelsoup/yidam#465`.
14. When you add a check, break it once to prove that it can fail.

Run `mise run check` before you commit. `README.md` explains the layers and how to make a release.
