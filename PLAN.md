# HyperWumpus Game Plan (Dec 17, 2026)

Handoff for Sonnet/Codex sessions. Work top to bottom. Each item has a "done when" so a session knows when to stop.

## Strategy (why this order)

1. **Holidays = families together.** Party games played in the same room are the fastest way to get real players. App Store proof: Heads Up! is #2 paid, Imposter Game is #4 Family (104K ratings, room code + "one phone" mode). Players are real people in a room, so feedback is instant.
2. **Sandbox validates for free.** Ship the party games first, send the link to the Sandbox group, and have them play with family over the break. Ask them for 3 things: did it work, did people laugh, would they play again.
3. **One engine, many games.** Hyper Vault and the party game share the same room-code system. Build it once and reuse it.
4. **Hyper Horde is the long game.** It's the best content game (streams, clips), but it needs roster work. It comes second.
5. **Troll game = clips.** Level Devil-style "the level lies to you" gets streamer reactions. Fold it into OOF Runner instead of starting a new game.
6. **Website is the storefront.** It only needs to point people at games and collect ideas. Professional stuff lives on misael-payan.web.app.

Rules that stay: original names and art only (no Jackbox, Heads Up, Genji, Wumpus names), use Misael's provided art exactly, no ads until a no-ads baseline is measured, no secrets in the repo.

---

## P0 — Holiday party pack (do first, this week)

### 1. Shared room engine
- Pull the network code out of `dice/index.html` into `shared/room.js`: `createRoom(name)`, `joinRoom(code,name)`, host-authoritative state, `?net=local` test mode, rejoin with the same id, kick, 12-player cap, TV/spectator join.
- Add **one-phone mode**: no network, players are added by name and the phone is passed around.
- **Done when:** dice and the party game both import it and the 3-phone Playwright test passes.

### 2. Hyper Vault v2 (`/dice/`)
- **Real dice mode (default choice in lobby):** "We have real dice" / "Use virtual dice". With real dice, the roller's phone shows two rows of 1–6 die faces. Tap one face per row, then Confirm. That gives sum and doubles. Virtual dice stay optional.
- **Calmer look:** drop the grid background, heavy glow, screen shake and constant confetti. Keep one accent color, big bank number, confetti only on a win.
- **New dice:** clean flat white dice with rounded corners and a soft shadow (classic, readable). Keep the skin picker but default to plain.
- **Big group mode:** host can pass-and-play for players without phones (add a name, host taps BANK for them).
- Name stays a placeholder until Misael picks one.
- **Done when:** a full game works with real dice and with virtual dice, on 3 phones and in one-phone mode.

### 3. Party game: "Who Did It?" (`/party/`)
The class idea (embarrassing stories) plus an imposter mode, in one app.
- **Mode A — Who Did It?:** everyone gets the same prompt ("Most embarrassing thing that happened at school"). Each player types a short true story. Stories show one at a time, anonymously. Everyone votes whose it is. Points: +1 for each correct guess, +1 to the author for each person fooled. Author reveals at the end of each story.
- **Mode B — Odd One Out:** everyone gets the same question except one player, who gets a slightly different one (like Imposter's Question Game, but our own prompts). Answers are shown, discuss, vote for the odd one.
- **Prompt packs:** Family (PG, default), Friends, Class/Icebreaker. 60+ original prompts per pack, written fresh.
- **Safety:** stories are never saved (broadcast only, cleared at game end), host can skip any story, 200-character limit, a "keep it PG" note on Family.
- **Works with:** phones only, TV optional, one-phone pass-around mode.
- **Done when:** 4 players can finish both modes, and one-phone mode works.

### 4. Homepage games-first
- Top of `index.html`: "Play with family" section with Hyper Vault and Who Did It? (big cards, one-line pitch, Play button).
- Under it: Hyper Horde, Squish Sort, OOF Runner.
- Add a short "Share with your Sandbox group" message Misael can paste.
- **Done when:** a new visitor reaches a party game in one tap on a phone.

**Validation step (Misael):** send both links to the Sandbox group with the 3 questions above. Collect answers before P1 is finished.

---

## P1 — Hyper Horde v6 → public

### 5. Make v6 the public build
- Copy `labs/hyper-horde-v6/` to `/hyper-horde/`. Make `/oof-survivors/` redirect there. Remove the duplicate homepage card.

### 6. Starter roster of 4 (others locked)
Starters cover the 4 roles. Others unlock by stage clears or quests (keep a dev unlock-all flag for testing).

| Hero | Role | Auto attack | Ability 1 | Ability 2 | Ultimate |
|---|---|---|---|---|---|
| **Blade** (white ninja) | Damage | Piercing sword wave | Dash-Slash (kills reset) | Smoke Bomb | Shadow Barrage |
| **Frost** (ice mage, Cyborg-inspired) | Control | **Ice shards** (fast piercing bolts; 3 hits = freeze 1.2s; bosses only slow) | Ice Wall | Blizzard | Absolute Zero |
| **Bulwark** | Tank | Hammer swing | Shield (tap toggle) | **Charge** (rush forward, stun) replaces Flame | Earth Shatter |
| **Hype Man** | Support | Note bolts | Heal Pulse | Hype Song (speed + damage) | **Drop the Beat** (bass shockwave knockback + heal everyone) |

- Locked later: Skirmisher, then heroes from unused sprites (gunslinger, welder, jetpack medic, hooded ninja, ice knight). Each needs its own kit before it ships.
- Team-ups: keep Frostblade Storm / Shatter Zero. Add **Frost + Blade passive**: during team-up, Blade's sword waves freeze (8s). Add one special pair for each starter combo (6 pairs).
- New character art comes from Misael (Gemini prompt already sent). Don't redraw.

### 7. Per-hero upgrades (remove generic Survivor.io items)
- Delete Shuriken, Rocket, Sound Wave, Orbit Blades and Shield Orb from the level-up pool.
- Each hero gets ~6 upgrades that change **their own** kit, for example:
  - **Blade:** wider wave, dash leaves a damage trail, longer smoke, extra barrage slashes.
  - **Frost:** more shards, freeze lasts longer, wall gets longer, blizzard follows you.
  - **Bulwark:** shield reflects shots, charge goes farther, shatter leaves cracks that slow.
  - **Hype Man:** heal also shields, song lasts longer, notes bounce.
- Keep 3 universal picks: max HP, move speed, gem magnet.

### 8. Fixes from playtest
- Ultimate banner text: cap the font so it fits on a 360px screen (measure and shrink, max 70% width). Show it for under 1s.
- Ult button: show the name only when ready (already), and the icon plus % when charging.
- **Done when:** each starter has a distinct kit and upgrade pool, no generic items appear, and the banner fits on an iPhone.

---

## P2 — OOF Runner → troll runner with your voice

### 9. Voice + troll update (`/oof-runner/`)
- **Voice jump sound (easy):** record a short clip; every jump plays it.
- **Voice control (hard mode):** mic loudness makes you jump (getUserMedia + AnalyserNode, threshold slider, works on https).
- **Troll levels:** short hand-made rooms where the level lies (spikes that move, floors that drop, a fake exit, a door that runs away). 10 rooms to start. Death counter shown big (good for clips).
- Keep the daily course.
- **Done when:** both voice modes work on iPhone Safari and the 10 troll rooms are beatable.

---

## P3 — Website = creator hub

### 10. Simplify hyperwumpus.github.io
- **Keep:** hero, games (party games first), a "characters" strip (LeadFlow wolf, Glitch, Nexus art as creative showcase), Twitch/YouTube, contact.
- **Remove:** YouTube Analytics Toolkit, Wumpus Studio, the website concepts, the LeadFlow demo and resumes. Link to **misael-payan.web.app** for the professional side.
- **Add:** "Send a video or game idea" form (reuse the Supabase feedback setup in `feedback/`).

---

## Parked / owned elsewhere
- **Squish Sort:** Codex is working on it. Don't touch.
- **Ads / $2.99 remove-ads / store builds:** after party-game validation.
- **LLC reminder:** Dec 28 (scheduled already).

## Testing rule for every item
Playwright on `http://localhost` with `?net=local` for multiplayer, check for page errors, screenshot at 390×780. Then push with `git -c push.negotiate=true push`.
