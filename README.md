# The Garden I Coded for You

A private, full-screen dedication from Ismail to Hind. The first tap starts a 64-second film with five photos and “Golden Brown” by The Stranglers. The letter opens with “Hanoudati,” then the ending reveals the moonlit garden automatically. The garden controls can reopen the letter or replay the film. Tap the foreground roses for memories, the golden flower for a secret, or a patch of earth to plant a flower. Drag to look around. Tap an open memory anywhere to return.

## Run locally

Use Node 22.12+ or Node 24 with npm. From the Garden-hind folder, run

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open [the local experience](http://127.0.0.1:5173/) or the address Vite prints. Use a browser with WebGL 2 for the full effect. A simpler Canvas version is available automatically if WebGL 2 is missing. The sound waveform toggles music. The wind icon reduces movement. Pause to reveal replay during the film. After the film the two bottom controls reopen the letter and replay the film.

For a local production check use

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

Open [the preview](http://127.0.0.1:4173/). The deployable site is in `dist/`. Opening the HTML with a file URL will skip the required server behavior.

## Personalize

The main file is [src/config/experience.ts](src/config/experience.ts). Restart Vite after adding, renaming or removing media and rebuild before distributing.

- Edit `name`, `nickname`, `author`, `date` (YYYY-MM-DD), `lang`, `dir`, `intro`, `invite`, `captions`, `memories`, `quote`, `letter`, `ui` and `secrets`. The invitation uses `nickname` and the letter has its own greeting in `letter[0]`. Language changes the document language and date formatting. Supply translations for the actual text. The first secret belongs to the golden flower.
- Keep the two featured files in `public/photos/`. Change `portrait.file` or `final.file` for a different extension. JPG, JPEG, PNG and WebP work. Add intermediate memories with names like `photo-04.webp` and `photo-05.png`. The build discovers files starting with `photo-` in alphabetical order. Avoid keeping obsolete versions or unrelated private files under `public/`.
- In `settings`, set `turn` to 1 for 90° clockwise, -1 for counterclockwise, or 0 for upright. The two numbers in `focus` locate the subject relative to the upright frame from the left and top. A centered subject has a focus of [0.5, 0.5]. The portrait samples luminance from the same upright canvas as its color layer.
- **When replacing final.jpg, set traceFinal to false.** The supplied white-jacket image has a hand-traced outline in [Silhouette.ts](src/three/Silhouette.ts). The mask only controls background visibility. Turning it off uses soft edges. To make a new one locally, trace the subject in a vector editor at the original image dimensions, export the path data, and adjust the canvas and scale in that file. Keep the head and hair inside the outline. The original photographs are never rewritten.
- The soundtrack uses the local slowed + reverb + extended version of “Golden Brown” in `public/music/golden-brown.mp3`. To change it, put your recording in `public/music/` and set `music.file` to its filename. Set `music.volume` between 0 and 1, `offset` in seconds and `loop` to true or false. Without a track, Web Audio generates a quiet arpeggio. Timing is visual and no song-specific beat markers are assumed.
- `timing` defines durations in seconds. Memory duration applies to each intermediate photograph and the final one. With the default timing the total is 52 seconds plus 3 seconds per memory including the finale. The normalized scene beats in [director.ts](src/systems/director.ts) stay stable when durations change. The letter starts appearing during the ending.
- `colors` lists rose, peony, lily, deep rose, lavender, gold and accent pink, in that order. Keep seven hexadecimal colors. `flowers` and `particles` are positive density multipliers. Try 0.6 to reduce load. Set `quality` to auto, low, medium or high. Low disables bloom. The renderer also lowers resolution after sustained slow frames. Local font files and their licenses are in `public/fonts/`.

### Supplied photographs

| Local name | Original filename prefix | Role |
| --- | --- | --- |
| portrait.jpg | 945579146 | Red sweater, ASCII and color |
| photo-01.jpg | 945397274 | Blue phone, clockwise |
| photo-02.jpg | 945605164 | Floral dress |
| photo-03.jpg | 944945915 | City view, counterclockwise |
| final.jpg | 945684708 | White jacket, garden and letter |

## Rendering and tests

React manages entry, controls and the letter. GSAP drives one shared clock. React Three Fiber keeps the WebGL canvas mounted. The portrait uses instanced glyphs and shared image coordinates. The flower shader evaluates tapered stems, leaves, sepals, layered petals and stamens at their own growth times. Lower detail meshes fill the distance. The sky, bloom, letter particles and wind share the scene clock. The garden reuses 18 planting slots and a bounded sparkle burst.

In development press **I** or visit [the inspector](http://127.0.0.1:5173/?inspect). Select a scene at bottom left and use play to continue. [Force Canvas mode](http://127.0.0.1:5173/?inspect&fallback) to test the fallback. These switches are development-only.

With Chrome installed and Vite on port 5173, run

```sh
npm test -- --quick
npm test
node tests/playback.mjs
```

The screenshot review uses Playwright Core and local Chrome. It records private JPGs in `.review/` and reports page and console errors. The playback check uses the default photos, timings and 393 × 852 touch emulation. Review the results and limitations in [TESTING.md](TESTING.md).

## Privacy and private Vercel deployment

Everything under `public/` is copied into the production build. **Anyone who can access an unprotected site may download the photographs and music directly.** A client-side PIN, a hidden link or noindex cannot protect them. This project has no analytics or remote image processing. The working folder is inside OneDrive, so check your own sync and sharing settings. Git ignores photos, music, test captures and the build. Back up these files privately before moving the project.

1. For offline sharing on this computer use the local preview above. For hosting, confirm you have permission to share the media with the provider and the recipient.
2. First create a Vercel project with a harmless empty site. Open **Settings → Deployment Protection** and configure authentication or password protection for **All Deployments**. Check plan availability. Standard Protection leaves production domains public. If the required access control is unavailable, keep the project local.
3. Test the empty deployment in a signed-out browser. Confirm that production domains and direct file requests require access. See [Vercel deployment protection](https://vercel.com/docs/deployment-protection).
4. Build locally. To avoid sending the source tree or test images, run `npx vercel link` **inside dist** and link the already protected project. Choose a static project with no additional build command and the current directory as output. Run `npx vercel` there for a preview. Verify the project and alias before every upload. Rebuilding empties dist, so link again as necessary.
5. Test the preview and a direct path such as `/photos/final.jpg` in a private browser. Only after confirming access control, use `npx vercel --prod` from that same linked build directory if production is wanted. Verify the production URL and the direct photo URL again before inviting Hind. See [Vercel CLI deploy](https://vercel.com/docs/cli/deploy).

No deployment is required to run or test this project.
