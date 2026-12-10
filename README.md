# Euchre'd

Euchre for you and a friend against two computer players. Runs in the browser, with online play over PeerJS.

- `engine/` rules and AI (TypeScript, run with `node --test engine/`)
- `web/app.html` the UI template, `build.mjs` inlines everything into one file
- `site/index.html` the built page that Netlify publishes
- `design/` style guide

Rebuild: `node build.mjs && cp web/index.html site/index.html`
