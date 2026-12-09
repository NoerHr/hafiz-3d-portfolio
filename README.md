# Hafiz Nur Rizki Portfolio

One-page interactive portfolio for **Hafiz Nur Rizki**, a product-minded frontend developer with experience in interface design, data operations, education, and project coordination.

- **Stack:** Next.js 16, TypeScript, Tailwind CSS v4, React Three Fiber, drei, GSAP, and Lenis.
- **Design:** editorial operations dossier with warm paper, pine green, sage, and one burnt-orange accent. Fraunces carries display type and Manrope carries interface text.
- **Spec:** `../SPEC.md`. The 9 December 2026 update supersedes the earlier themed-hero direction.

## Run

```bash
npm install
npm run dev
npm run build
npm start
```

On this VM, use `TMPDIR=/dev/shm` for install and build work.

## Experience

- **Hero:** interactive real photo of Hafiz. A lazy-loaded Three.js shader uses the photograph itself as its texture: pointer proximity lifts and lenses the surface, drag adds a slight chromatic split, and click, tap, Enter, or Space sends a pulse and changes the current-focus label. The plain photo is the loading, no-WebGL, and reduced-motion fallback. A cursor-reactive canvas contour field runs behind the hero, primary calls to action are magnetic, and the portrait panel parallaxes on scroll. Horizontal drag moves the crop and springs back; arrow keys shift the photo and Escape resets it. The 3D avatar was removed on 9 December 2026 because the model did not resemble Hafiz closely enough; do not restore it without a new instruction from Hafiz. The project gallery and Project Plaza remain 3D.
- **Motion patterns:** adapted originally after a 21st.dev audit on 9 December 2026 (magnetic buttons, tilt cards, flow-field backgrounds, arc gallery). No 21st.dev code was copied; its source is account-gated and per-component licences were often unclear from public pages. Aurora gradients, glass docks, glow cards, and cosmic or neural-network backgrounds were rejected as off-identity.
- **About:** grouped capability index for Build, Data and quality, and Product and operations. Selecting a capability shows linked project evidence. The experience ledger and evidence strip preserve the verified career facts.
- **Works:** featured WRM Board case with a subtle pointer tilt and sheen, interactive curved Three.js project gallery, and a complete project index. Every project opens the same five-part case-study modal.
- **Playground:** Project Plaza driving exercise with five project stands, five checkpoint tokens, a contact gate, timer, best time, boost, hop, respawn, mute, keyboard controls, and mobile joystick. It loads only after the visitor chooses to play.
- **Chat:** the public message board is honestly marked as in preparation. Email and GitHub actions work now.
- **Footer:** direct email, GitHub, and LinkedIn contact ledger.

## Content rules

- Project facts live in `content/projects.ts`.
- Missing facts are marked "Details to be added. Hafiz to confirm." They are never invented.
- English and Indonesian interface copy lives in `content/i18n.ts`.
- The CV is `public/hafiz-nur-rizki-cv.docx`.
- No secrets or API keys belong in this repo.

## Pending

- Public message board backend, planned with GitHub sign-in, a 50-message history, and automatic deletion after 30 days.
- Deployment remains separate from local development and requires Hafiz approval before pushing or publishing changes.
