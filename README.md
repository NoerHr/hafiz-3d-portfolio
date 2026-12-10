# Hafiz Nur Rizki Portfolio

One-page interactive portfolio for **Hafiz Nur Rizki**, a product-minded frontend developer with experience in interface design, data operations, education, and project coordination.

- **Stack:** Next.js 16, TypeScript, Tailwind CSS v4, React Three Fiber, drei, GSAP, and Lenis.
- **Design:** editorial magazine chapters. Deep forest cover, cream and sand spreads, terracotta as the hot accent, sage as support. Fraunces carries the Didone-like display voice, Archivo labels the issue furniture, and Manrope carries body copy. The tall arch is the identity motif across the portrait, panels, gallery, and modal.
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

- **Hero:** layered magazine cover, not a quiet split. The lead Hero look uses the photo Hafiz uploaded to the Drive Ktp folder as "Hero", cropped waist-up from the mirror selfie and flipped horizontally so the shirt text reads correctly while the calligraphy ornament, air conditioner, and most of the floor stay outside the crop. The balcony look is the second option. Both sit in a tall arch mask with an offset terracotta arch and outline behind it. The Didone name overlaps the arch edge, role words sit in the background, an issue meta row and focus rail frame the first viewport, a selected WRM Board preview overlaps the portrait on desktop, and an off-axis caption carries the focus label plus Hero/Balcony switcher. A lazy-loaded Three.js shader uses the photograph itself as its texture: pointer proximity lifts and lenses the surface, drag adds a slight chromatic split, and click, tap, Enter, or Space sends a pulse and changes the focus label. The plain photo is the loading, no-WebGL, and reduced-motion fallback. Motion is one opening choreography: name lines rise, the arch photo clip-reveals and settles, then the actions enter. Only the primary call to action is magnetic, and the photo parallaxes lightly on scroll. On mobile the arch photo appears in the first viewport after the name, pitch, and focus rail. The 3D avatar was removed on 9 December 2026 because the model did not resemble Hafiz closely enough; do not restore it without a new instruction from Hafiz. The project gallery and Project Plaza remain 3D.
- **Motion patterns:** adapted originally after reference audits on 9 and 10 December 2026 (editorial luxe magazine spreads, organic modernism arch masks, arch cutout and parallax heroes, cinematic reveal, fashion carousel, editorial gallery, Awwwards focused and vertical editorial portfolios, magnetic buttons, tilt cards, and arc gallery). No reference code was copied; 21st.dev source is account-gated and per-component licences were often unclear from public pages. Aurora gradients, glass docks, glow cards, cosmic or neural-network backgrounds, runway shop-the-look rails, and spotlight petal effects were rejected as off-identity or commerce-led.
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
