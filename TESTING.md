# Local verification

## Passed

- `npm run build` ran strict TypeScript checking and produced the static Vite build in `dist/`.
- Compared SHA-256 hashes of the five project JPGs with their corresponding Downloads files. All five matched. The two sideways images are rotated in browser memory.
- Ran `npm test` against Vite with headless Chrome. Reviewed screenshots of the invitation, partial and complete ASCII, color transition, memories, seed release, stem, bud, opening petals, first rose, portrait with surrounding blooms, pullback, sunset, night, forming particles, name, letter and exploration. The eight layout sizes were 360 × 800, 375 × 812, 390 × 844, 393 × 852, 430 × 932, 768 × 1024, 1366 × 768 and 1920 × 1080. The final quick review after GPU optimizations reported no shader or page errors.
- `node tests/playback.mjs` ran from the initial tap to replay at 393 × 852 with touch emulation. It checked that Web Audio was created only on interaction, that pause suspended audio and held film progress, and that resume advanced playback. It toggled mute, reached the letter, entered the garden, opened the golden flower message and a photo, reopened the letter and replayed with one audio context. A touch dismissal bug found during this run was fixed and the full test rerun successfully.
- After the English update, the full playback check verified the invitation, date, “Hanoudati,” greeting, garden button and golden flower message. It detected a non-silent signal from `golden-brown.mp3`, checked MP3 pause and resume, and confirmed that replay used the same player from the beginning. The production MP3 matched the original Downloads file by SHA-256.
- `node tests/variants.mjs` exercised the low quality setting, reduced motion, a forced Canvas fallback, tap and drag input and viewport rotation. It confirmed the garden stayed active after rotation. These checks don't measure frame rate or validate every planted flower.
- Visual revisions included separating the macro bloom from the portrait, lowering night exposure, adjusting the name and quote, hand-tracing the final silhouette, and bringing the flowers into the phone letter composition.

## Limits

- Chrome was run headlessly on Windows with WebGL software rendering available. No physical iPhone, Android device, native Safari or Edge test was performed. Device frame rates, battery use, real safe areas and iOS audio interruptions still need hardware verification.
- The soundtrack starts with the film. Individual scenes are timed independently of the recording. Neither Instagram clip was accessible, so the written brief guided the scenes.
- All supplied photos are mirror shots. Phones and hands obscure parts of Hind's face. The artwork keeps those details. The hand-drawn outline may leave slight fringes around hair and sleeves.
- The garden is procedural and stylized. Distance, fog, lighting and emission are shader approximations. Distant flowers use simplified meshes and the scene does not simulate full optical depth of field or physical shadow maps. The seed-to-flower transition uses shared timing and pooled effects rather than a persistent one-to-one simulation of every glyph. Canvas mode has a simpler 2D garden without the full 3D growth and particle effects.
- Private screenshots are stored locally under `.review/`. No site was published or tested on Vercel.
