# Euchre'd table refresh — design brief

**Summary:** Refresh Euchre'd's in-game table UI so it feels tactile and physical (real cards on a real surface). It builds on the current look and keeps the palette, Bricolage and the menu's geometric shapes.

- **Date:** 2026-12-10
- **Status:** confirmed. The user answered the direction questions directly. The grill and cold read were skipped at the user's request so the workflow could proceed.
- **Scope:** UI only. No changes to `engine/`, `web/app.html` or `site/`. The output is proposals and standalone mocks. Nothing is committed or pushed. Never put `[deploy]` in a commit message.

## Open questions
1. Surface material: felt (green/teal cloth) or paper (warm, printed card-table). The mock proposes a third option, a toned paper "baize" in the existing teal family; the user must pick.
2. Card face style: keep Georgia pips and Bricolage indices, or move to a more traditional court-card treatment? The mock keeps the current faces and only adds physicality (edge, paper grain, layered shadow).
3. Avatars: initials-in-circles made bolder, or illustrated/geometric "token" characters drawn from the menu shapes?
4. Should the 3D scene files (`web/scene3d.js`, `web/scenefelt.js`) be revived? There was an earlier exploration of a "cozy 3D room" (see PLAN.md). This brief assumes 2D CSS/SVG only.

## What
Euchre'd is a browser Euchre game: you and a friend (or an AI partner) play against two bots, with online play over PeerJS. The menu already has a distinct personality: a flat, Bauhaus-ish look with geometric circles drifting with parallax on warm paper (#F7F5EF). The game table doesn't carry that personality:

- The table is a pale disc (`#tbl`, #EFECE2) floating in empty space. It has no material, no edge and no depth.
- Avatars (`.pxav`) are plain 56px circles holding a letter. Partner and opponents are told apart only by red vs black.
- Score (`#score`, `.trk`) is a pair of small card icons plus a digit in the top-left. It's hard to read at a glance.
- Trump, the turned-up card and the maker (`#info`) are a right-aligned grey text readout. Trump is the most important game-state fact, and it reads as a footnote.
- The cards (`.card`) are white rectangles with a flat shadow. They feel digital rather than like cardstock.

## Who / context
- Casual players, often two friends playing remotely on a call. They are relaxed, social and play repeated hands.
- Devices: desktop (≈1280×800) and phone portrait (≈390×844) are both first-class. A short-landscape layout mode exists too.
- Practice mode with a coach (`#coach`) is for people who are learning.

## JTBD
"When I want to hang out with a friend over a card game, let me sit down at a table together quickly and always know what's going on: whose turn it is, what's trump, and who's winning. That way we can talk and play instead of squinting at the UI."

## Brand & mood
- **Keep:** the palette (yel #E8A33A, blu #1E7C7A, moss #4E8A4A, mar #D2343A, acc #C8432B, pink #EBBFB2, cream #E9D6B2, paper #F7F5EF, ink #1B1B1F), the Bricolage variable font and the geometric circles/dots motif.
- **Feel:** *tactile*, meaning things look like they have thickness, weight and material. *Cozy*, like a kitchen-table game night, not a casino. *Clear*, meaning state is readable in under a second.
- Concrete test for "tactile": a card should show an edge (a 1–2px darker underside), a two-layer shadow (contact plus ambient), and subtle surface grain. The table should have a visible rim and a surface texture.

## Device + constraints
- A single-file build (`build.mjs` inlines everything). Any texture must be CSS/SVG noise or tiny inline data, not big images.
- The existing layout engine computes `--T`, seat positions and `--msgB`/`--ctlB`. Proposals must respect those variables, not replace them.
- Phone tap targets stay ≥ 44px for primary actions. The recent audit set the menu to 30px minimum.

## References
- The current menu (internal reference for personality).
- Balatro-style "card juice", which PLAN.md already names as the original inspiration.
- Physical card tables: felt baize with a wooden or leather rim.

## Taste signals (dealer pins)
- Font: Bricolage stays. Georgia stays for pips.
- Color: the palette is locked. Red (`--acc`) is "us", ink is "them".
- Density: airy is fine, but not empty. The table should fill its space.
- Motion: existing springy easing (`--ease: cubic-bezier(.2,.8,.2,1)`) is liked. Keep it.
