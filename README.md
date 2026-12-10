# Hafiz Nur Rizki Portfolio

One-page interactive portfolio for **Hafiz Nur Rizki**, a product-minded frontend developer with experience in interface design, data operations, education, and project coordination.

- **Stack:** Next.js 16, TypeScript, Tailwind CSS v4, React Three Fiber, drei, GSAP, and Lenis.
- **Design:** ivory fashion editorial. Near-white canvas, ink type, pine as the main accent, burnt orange used sparingly, and the photograph carries the colour. Archivo tight grotesk carries headlines, Manrope carries interface text, and Fraunces italic is a small editorial accent.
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

- **Hero:** quiet split hero with a half-body portrait as the single focal point. The lead Hero look uses the photo Hafiz uploaded to the Drive Ktp folder as "Hero", cropped waist-up from the mirror selfie and flipped horizontally so the shirt text reads correctly while the calligraphy ornament, air conditioner, and most of the floor stay outside the crop. The balcony look is the second option. Both sit in a clean 4:5 panel with no overlay print, gradient, stats, or long hint. One caption row under the photo carries the focus label and the Hero/Balcony switcher. A lazy-loaded Three.js shader uses the photograph itself as its texture: pointer proximity lifts and lenses the surface, drag adds a slight chromatic split, and click, tap, Enter, or Space sends a pulse and changes the focus label. The plain photo is the loading, no-WebGL, and reduced-motion fallback. Motion is one opening choreography: name lines rise, the photo clip-reveals and settles, then the actions enter. Only the primary call to action is magnetic, and the photo parallaxes lightly on scroll. On mobile the photo appears in the first viewport, right after the name and pitch. The 3D avatar was removed on 9 December 2026 because the model did not resemble Hafiz closely enough; do not restore it without a new instruction from Hafiz. The project gallery and Project Plaza remain 3D.
- **Motion patterns:** adapted originally after 21st.dev audits on 9 and 10 December 2026 (magnetic buttons, tilt cards, flow-field backgrounds, arc gallery, editorial collage hero, morph gallery grayscale-to-colour prints, photo deck, KNOCKOUT editorial grid). No 21st.dev code was copied; its source is account-gated and per-component licences were often unclear from public pages. Aurora gradients, glass docks, glow cards, cosmic or neural-network backgrounds, runway shop-the-look rails, and spotlight petal effects were rejected as off-identity or commerce-led.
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
