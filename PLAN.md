# Euchre 3D — Game Plan

Goal: a 4-seat Euchre game you play with your partner (2 humans, partners sit opposite) against 2 AI opponents. Also solo (you + AI partner), practice with tooltips, and a tutorial. Look: cozy 3D "Escape Game" room, first-person view of your hand (Balatro-style card juice).

Status: PLAN + UI STYLE DEMO only. No game code until a style is picked.

---

## 1. Rules engine (build first, pure TypeScript, no UI)

Deck: 24 cards (9–A, 4 suits), 5 cards each, 4-card kitty, top card turned up.

| Area | Implementation |
|---|---|
| Bidding round 1 | Each player (left of dealer first): pass or "order up" the turned card. Dealer picks it up, discards one. |
| Bidding round 2 | Turned card's suit is barred; each player may name any other suit or pass. |
| Stick the dealer (toggle) | If all pass round 2, dealer must name a suit. Off = hands are thrown in, next dealer. |
| Bowers | Right bower = J of trump (highest), left bower = J of same-colour suit (counts as trump). Trump order: R, L, A, K, Q, 10, 9. |
| Go alone (toggle allow) | Maker declares loner; partner sits out. Opponents' defender-alone also optional later. |
| Play | Must follow suit (left bower follows trump, not its printed suit). Highest trump or highest of led suit wins. |
| Scoring | Makers 3–4 tricks = 1; all 5 = 2; alone 5 = 4; alone 3–4 = 1; euchred (makers < 3) = 2 to defenders. Game to 10 (setting: 5/7/10). |
| Farmer's hand (toggle) | Hand of all 9s and 10s (variants: only 9s / 9s+10s / 5 of 9–10) → player may reveal it and swap the whole hand for the 4-card kitty (your house rule), or alternatively force a redeal. Setting picks which. |
| Score tracker | 2-card + 3-card tracker per team (see §4); same logic drives a numeric score. |
| Dealer / seats | Deal rotates left. Seat 0 = you (south), 2 = partner (north). |

Deliverables: `engine/` with immutable state + `legalMoves()`, `applyAction()`, full unit tests (property tests for trick winner and bowers; scripted scenarios for every scoring case, farmer's hand, stick-the-dealer, loner).

## 2. AI players (settable difficulty)

Standard techniques, layered by difficulty:

| Level | Bidding | Card play |
|---|---|---|
| Beginner | Orders up with ≥2 trump; random-ish; sometimes misplays | Follows suit, plays random legal card, no tracking |
| Intermediate | Hand-strength heuristic (point values: R=7, L=6, A=4, K=3, ... + off-suit aces, dealer bonus, position adjustment) | Rule-based: lead trump if maker w/ bowers, lead off-ace when defending, second-hand low, third-hand high, don't trump partner's winner |
| Advanced | Same plus partner-signalling awareness and score-based aggression (e.g. go alone at 8-8 only with a lock) | Card counting + suit-void inference ("belief state") |
| Expert | Monte-Carlo bidding (simulate N deals consistent with what's known) | **PIMC / determinized Monte Carlo** (sample hidden hands consistent with beliefs, rollout with Intermediate policy, pick best average); upgrade path to ISMCTS |

AI runs in a Web Worker so the UI never stalls. AI also powers: the AI partner in solo, "hint" in practice mode, and optional "what would the AI play?" explanations.

## 3. Modes

1. **Play with partner (online)** – room code, 2 humans + 2 AI (difficulty setting). Disconnect → AI takes over seat; rejoin reclaims it.
2. **Solo** – you + AI partner vs 2 AI.
3. **Practice** – solo with tooltips, hint button, undo, "show AI reasoning", replay last hand.
4. **Tutorial** – scripted deals, ~8 lessons: trick-taking → trump → bowers → bidding → going alone → scoring → farmer's hand → strategy. Each ends with a mini-quiz hand that must be played correctly.
5. **Tooltips layer** – toggle at any time; shows legal/illegal reason on hover ("Must follow ♠"), bower explanation, bid-strength meter, "partner is winning — don't trump."

## 4. 3D presentation

- **Engine/tech**: Three.js via React Three Fiber (+ drei, postprocessing); React DOM overlay for HUD/menus; Zustand store. Vite + TypeScript.
- **Scene**: cozy escape-room study — table with green felt, lamp pool-lighting, shelves, window; camera at seat POV looking down at your fan of 5 cards, table beyond, partner across, opponents at sides.
- **Avatars**: stylised low-poly characters (3–4 base bodies, customizable colours/hats). Idle breathing, look at current player, react to bids/euchres (emote set). Source: build in Blender / or CC0 kits; GLB loaded with drei.
- **Cards**: instanced meshes with custom face atlas; Balatro-style: hover lift + tilt toward cursor, spring-physics drag, fan arc, flip, shine/foil on bowers, screen-shake on euchre.
- **Score tracker**: physical 2 and 3 cards on table (2/3 red for one team, 2/3 black for the other; the 3 flips/overlaps to cover pips), plus a plain HUD number.
- **Audio**: card slap, shuffle, lamp hum ambience, music toggle.
- **Accessibility**: colour-blind suit shapes, reduced-motion, large-card mode, keyboard play, mobile touch.

## 5. Multiplayer options (checked)

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| **WebRTC P2P (Trystero/PeerJS) with room code, host-authoritative** | No server cost, near-zero latency, ships as static site | NAT edge cases (needs TURN fallback), host could peek | **Start here** |
| WebSocket server (PartyKit / Cloudflare Durable Objects) | Authoritative, hides cards from cheaters, reconnect easy | Small hosting cost | Upgrade if you want public lobbies |
| Firebase / Supabase realtime | Easy persistence, accounts | Latency, vendor lock-in | Only if you want accounts/stats |
| Hot-seat / same screen | Trivial | Can't hide hands | Skip |

Design the engine so the host holds the full state and sends each client only its own hand → swapping transport later is a small change.

## 6. Platform / engine alternatives (checked)

| Option | Fit |
|---|---|
| **Web (R3F), deployed static, PWA** | **Recommended**: send partner a link, works on Mac/iPad/phone, easiest online play |
| Godot 4 | Great 3D/tools, web export heavier, weaker online sharing |
| Unity | Overkill; WebGL builds large |
| Native Swift/RealityKit | Mac/iOS only; partner needs same platform |
| Wrap web in Tauri/Capacitor later | Possible for app-store/desktop builds |

## 7. Phases

0. **Style demo (this step)** – pick look.
1. Engine + tests + CLI sim (AI vs AI, win-rate by level for validation).
2. AI levels 1–3, then PIMC; tournament harness proving each level beats the one below.
3. 2D functional UI (cards on a plain table) – full playable loop, tooltips, settings.
4. 3D scene, avatars, hand POV, juice.
5. Online partner play + reconnect.
6. Tutorial + practice mode.
7. Polish: audio, accessibility, perf, PWA, deploy.

## 8. Settings summary
Difficulty (per AI seat) · stick the dealer · allow alone · farmer's hand (off / redeal / swap-kitty) · win target 5/7/10 · tooltips (off / light / full) · card-speed · colour-blind mode · avatar customization.

## 9. Open questions
- Tracker colours: team A = red 2&3, team B = black 2&3? (assumed)
- Farmer's hand trigger: all 9s+10s only, or any 5 cards ≤10? (assumed 9s/10s only)
- Opponent loner defence ("going alone against") needed?

---
## Decisions log
- **Style: A (Cozy Escape Room)** chosen.
- Phase 1 started: `engine/euchre.ts` + `engine/euchre.test.ts` (run: `node --test engine/`, Node 22+). 12 tests pass, incl. 200 random full games.
- Farmer's swap as implemented: player keeps their 2 highest cards and swaps the other 3 for the 3 face-down kitty cards (upcard untouched), then still bids. Redeal mode also available.
- Online partner play: PeerJS (vendored peerjs@1.5.4), host-authoritative, room codes, AI covers a dropped partner.
- 3D cozy room done in plain three.js r160 (vendored, `web/scene3d.js`); hand stays a DOM overlay with Balatro-style tilt. 2D view kept as a setting. Build: `node build.mjs` → `web/index.html`.
