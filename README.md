# Hafiz 3D Portfolio — Phase 1 MVP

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
- **Playground / Chat** — placeholder sections ("Coming in Phase 3/4") so the page structure matches the spec.
- **Footer** — email, GitHub, LinkedIn.

## Still placeholder (next phases)

- `public/avatar.glb` — **not in the repo.** Ready Player Me is blocked on this VM's egress; Avaturn is the fallback, or Hafiz generates it in his own Chrome. Dropping `avatar.glb` into `public/` just works — no code change.
- Mask shader (hover-disc reveal, `onBeforeCompile`) — Phase 2, with the 3D curved gallery.
- Game (Playground) — Phase 3. Chat (Supabase) — Phase 4. See `lib/supabase.ts` (stub, no keys).

## Notes

- No secrets or API keys in this repo. Git is local only — **not pushed** (no GitHub repo created yet).
- `face-standin.webp` is candidate 2 (Hafiz's pick, 29 Nov). CV is `public/hafiz-nur-rizki-cv.docx`.
