# Hafiz 3D Portfolio — Phase 3 (Web-Swing Circuit game)

One-page interactive portfolio for **Hafiz Nur Rizki** — developer, data & supply-chain builder, spider-hero by hover.

- **Stack:** Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + React Three Fiber + drei + GSAP + Lenis
- **Design:** lape-style poster type, red `#C8102E` + navy `#0F2440` + amber `#F59E0B` + off-white `#F9F7F2`. Mobile-first; 3D is progressive enhancement.
- **Spec:** `../SPEC.md` (source of truth — all 17 sections)

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (must pass)
npm start        # serve the production build
```

> On this VM, use `TMPDIR=/dev/shm` for install/build (home is near its disk quota and `/tmp` is a 512 MB tmpfs).

## What's in Phase 1

- **Nav** — logo H., section links, sound toggle (visual only for now), EN/ID toggle (persisted in localStorage).
- **Hero** — giant HAFIZ poster type + avatar area. The R3F canvas is lazy-loaded (`dynamic`, `ssr:false`, pixel ratio capped at 1.5). It HEAD-checks `/avatar.glb`: if present it renders the 3D avatar (idle float + pointer-follow head); if missing it falls back to the 2D photo stand-in (`public/face-standin.webp`) with a tap-to-reveal Arachnid Hafiz preview.
- **About** — ~150-word intro (no GPA), interactive spider-web skill diagram (18 LinkedIn skills; click a node → projects that prove it), 8-point timeline, animated stats (6+ projects, 100+ sessions, 5+ SOPs, 2 TWM products), Download CV button.
- **Works** — 2D grid of 7 projects (`content/projects.ts` — shared data for the Phase 2 3D gallery). Each card opens a case-study modal: Context / Problem & Objective / Process & Reasoning / Evidence & Outcomes / Results & Learning. Missing facts are marked "Details to be added — Hafiz to confirm." — never invented.
- **Playground** — Web-Swing Circuit spider-kart game (Phase 3): 44×44 m plaza, kinematic arcade physics (no physics engine), 5 project stands that open the same case-study modal as Works, 5 collectible webs (easter-egg achievements, best time in localStorage), Contact gate that opens the chat section. WASD/arrows + Shift boost + Space hop + R respawn; mobile joystick + Boost/Hop buttons. Lazy-loaded via dynamic import — 0 KB on first load, starts only on PLAY; WebAudio oscillator sounds, no audio files; render pauses off-screen / tab-hidden.
- **Chat** — placeholder ("Coming in Phase 4") so the page structure matches the spec.
- **Footer** — email, GitHub, LinkedIn.

## Still placeholder (next phases)

- `public/avatar.glb` — **not in the repo.** Ready Player Me is blocked on this VM's egress; Avaturn retry in progress (cloud Env 2, needs Hafiz's Google sign-in). Dropping `avatar.glb` into `public/` just works — no code change.
- Mask shader (hover-disc reveal, `onBeforeCompile`) — waits for the GLB.
- 3D curved gallery — **done** (Phase 2, commit `9364129`).
- Chat (Supabase) — Phase 4. See `lib/supabase.ts` (stub, no keys).

## Notes

- No secrets or API keys in this repo. Live on GitHub: https://github.com/NoerHr/hafiz-3d-portfolio (public, branch `master`).
- `face-standin.webp` is candidate 2 (Hafiz's pick, 29 Nov). CV is `public/hafiz-nur-rizki-cv.docx`.
