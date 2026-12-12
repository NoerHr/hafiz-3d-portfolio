# Hafiz Nur Rizki Portfolio

One-page interactive portfolio for **Hafiz Nur Rizki**, a product-minded frontend developer with experience in interface design, data operations, education, and project coordination.

- **Stack:** Next.js 16, TypeScript, Tailwind CSS v4, React Three Fiber, drei, GSAP, and Lenis.
- **Design:** clean two-column portfolio. Cream canvas, ink type, deep forest as the secondary field, terracotta as the single accent. Space Grotesk carries display type, Inter carries body copy and UI. The layout uses a strict 12-column grid, a 62rem container, and a tall arch portrait with a quiet terracotta offset. No background words and no overlapping cards.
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

- **Hero:** clean two-column grid, not a layered magazine cover. The lead Hero look uses the photo Hafiz uploaded to the Drive Ktp folder as "Hero", cropped waist-up from the mirror selfie and flipped horizontally so the shirt text reads correctly while the calligraphy ornament, air conditioner, and most of the floor stay outside the crop. The balcony look is the second option. Both sit in a tall arch mask with a thin 6px arch-matched terracotta offset at 60% opacity. The Space Grotesk name, pitch, focus chips, and actions occupy the left five columns; the portrait occupies the right six columns. Focus and the Hero/Balcony switcher sit in a separate bordered control row below the photo, and the featured WRM Board case sits in its own row below the grid. Focus chips are real buttons: Product thinking scrolls to Works, Frontend craft to the project index, Data operations to the capability index, and each sets the focus label with an animated change. Look switching crossfades 0.7s between photos with a small 1.035 to 1 scale settle and a caption handover. A lazy-loaded Three.js shader uses the photograph itself as its texture: pointer proximity lifts and lenses the surface (follow 0.07, lift 0.26, lens 0.042, chromatic split capped at 0.008), drag adds a slight chromatic split, and click, tap, Enter, or Space sends a pulse and changes the focus label. Pointer parallax moves the portrait 14px/8px with an 8/5 degree tilt, and scroll adds a gentle portrait drift (max 24px) and settle (min scale 0.97) while the arch offset counter-moves at half the drift. The plain photo is the loading, no-WebGL, and reduced-motion fallback. Motion is one layered opening choreography: name lines rise first, then kicker, pitch, chips, actions, control row, and featured row enter on a 0.08s to 0.8s stagger ladder. A thin terracotta scroll-progress bar sits under the navigation. Only the primary call to action is magnetic. Reduced motion turns off pointer, scroll, and shader motion while keeping the photo, look switching, and focus changes working. On mobile the name, pitch, focus chips, and actions come first, then the arch photo; all chips wrap and nothing is clipped. The 3D avatar was removed on 9 December 2026 because the model did not resemble Hafiz closely enough; do not restore it without a new instruction from Hafiz. The project gallery and Project Plaza remain 3D.
- **Motion patterns:** adapted originally after reference audits on 9 and 10 December 2026 (editorial luxe magazine spreads, organic modernism arch masks, arch cutout and parallax heroes, cinematic reveal, fashion carousel, editorial gallery, Awwwards focused and vertical editorial portfolios, magnetic buttons, tilt cards, and arc gallery). No reference code was copied; 21st.dev source is account-gated and per-component licences were often unclear from public pages. Aurora gradients, glass docks, glow cards, cosmic or neural-network backgrounds, runway shop-the-look rails, and spotlight petal effects were rejected as off-identity or commerce-led.
- **Motion system (deepened 11 December 2026):** every motion has one job: reveal, feedback, or navigation. Scroll reveals use four kinds with per-section character, not one generic animation: rise, row, wipe (0.85s), line (0.9s), plus a scale kind (0.96 to 1, 0.75s). Stats count up on entering the viewport and their cells stagger 0.08s; timeline rows stagger 0.05s capped at 0.3s; FLOW chips stagger 0.1s plus 0.06s each and lift 3px on hover; project rows show a hover arrow; the gallery shows a hovered-project label and its drag inertia moves the centred card (verified by label change). The case-study modal enters in 0.35s with sections staggered 0.08s plus 0.06s each and the footer at 0.42s, and exits with a 0.22s fade before unmounting; Escape, backdrop click, and both close buttons share one close path. The About skill panel crossfades 0.35s on change. The navigation carries the scroll-progress bar, icon swaps rotate 0.35s on theme, sound, and language toggles, and mobile menu links stagger in 45ms apart. Language switching fades the content over 0.38s. In the game, the checkpoint chip pops 0.3s when the count changes and toasts pop with a 0.3s spring; the contact gate enters with the modal animations. Buttons press to scale 0.97; footer contact values slide 6px on hover. Rejected again in this pass: endless loops, purely decorative motion, generic gradients and glows, and any effect that covers the photo or collides with text. Reduced motion disables all non-essential motion and shows the final composition with every control still working.
- **About:** grouped capability index for Build, Data and quality, and Product and operations. Selecting a capability shows linked project evidence with a smooth 0.35s content transition. The experience ledger and evidence strip preserve the verified career facts. Long body copy is Inter regular; Space Grotesk is reserved for headings and key numbers.
- **Works:** featured WRM Board case with a stronger pointer tilt (4.6/3.6 degrees, up from 3.4/2.6) and sheen (640px radius, 0.14 opacity), interactive curved Three.js project gallery, and a complete project index. Every project opens the same five-part case-study modal. Under reduced motion or without WebGL, the gallery is replaced by a calm static card index of the same seven projects, each opening the same modal. Flow labels (Draft, Approved, ACC FD, Order, Done) use 12px grotesk, no wrapping, so each label stays on one line inside its chip.
- **Playground:** Project Plaza driving exercise with five project stands, five checkpoint tokens, a contact gate, timer, best time, boost, hop, respawn, mute, keyboard controls, and mobile joystick. A race portal on the east side of the plaza teleports to a three-lap race against three AI rivals with countdown, live position, and a best race time. It loads only after the visitor chooses to play.
- **Chat:** live public message board on Supabase (project `hafiz-portfolio`, ref `ydubqfzkyxkozqtpvuvn`). Anyone can read; GitHub OAuth sign-in is required to write. The last 50 messages from the last 30 days are shown, new messages arrive over Realtime, bodies are capped at 500 characters, and the client enforces one message every 5 seconds. Table `public.messages` uses row level security: public SELECT, INSERT only as the signed-in user. Email and GitHub contact actions remain beside the chat box.
- **Footer:** direct email, GitHub, and LinkedIn contact ledger.

## Content rules

- Project facts live in `content/projects.ts`.
- Missing facts are marked "Details to be added. Hafiz to confirm." They are never invented.
- English and Indonesian interface copy lives in `content/i18n.ts`.
- The CV is `public/hafiz-nur-rizki-cv.docx`.
- No secrets belong in this repo. The Supabase publishable key in `lib/supabase.ts` is a public client key guarded by row level security; the service role key must never be added.

## Pending

- Public message board backend, planned with GitHub sign-in, a 50-message history, and automatic deletion after 30 days.
- Deployment remains separate from local development and requires Hafiz approval before pushing or publishing changes.
