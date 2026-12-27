# Gaurav Pawar · interactive portfolio

Run commands from this directory with Node 22.16+ and npm 10.9+. Keep the enclosing kit layout. Vite reads ../../specs/PROFILE.json at build time and includes only the selected fields. Changes to case studies and cover art live in src/content/works and public/works. Each Markdown filename must match a profile project slug.

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm run build
npm run preview
```

Use the URL printed by Vite. On Windows, use npm.cmd if PowerShell consumes extra command flags. The server binds to loopback. No environment variables, accounts, or API credentials are needed for the procedural version.

## Experience

- Scroll down and back, or use Journey, Experiments and Contact. Activate the eye sticker to trigger the wink. The masthead uses Gaurav’s custom GP signature and the portrait sits on a cobalt disc over cream paper. Cursor motion drives parallax, a small camera orbit and bounded eye movement beneath the animated eyelids. Touch skips cursor tracking.
- Each résumé item in src/data/focusPoints.ts defines its anchor and camera framing. A paused Three mixer drives the same 24 fps timeline for procedural and imported rigs. The desktop and phone presets use different pixel budgets. The procedural character breathes between camera moves. When the camera settles the visible portrait requests 25 frames per second on desktop or 20 in compact mode. Blinks and input wake full-rate rendering. Hidden tabs, open dialogs and the fully covered gallery suspend the idle loop.
- Jump among projects using the numbered controls. With a control focused, Left, Right, Home and End move along the strip. Open a case study from the index or the horizontal strip. A fine ring around Close tracks reading progress. Next project cycles through the gallery. Tab and Shift+Tab stay inside the open dialog. Escape, the close button or a backdrop click returns to the trigger.
- Reduced motion keeps the same live scene and holds one pose, so the composition never changes. It follows the system setting until the visitor chooses in Experience Settings. A missing WebGL2 context, missing float color attachments, a failed scene import or context loss leaves a poster and usable HTML.
- Experience Settings holds motion, graphics quality, sound and the music player. `src/store.ts` keeps one record in localStorage (`curious-prefs`) and every page reads it.
- `/review/` is a plain page for recruiters with no 3D. It prints. `/on-repeat/` is the record collection. `/memories/` redirects to `/achievements/`.
- The opening blink runs once per browser session, when the live portrait takes over from the still. Any input ends it.

## Replacing the character

Use only an approved owner model. Put an uncompressed, self-contained export in public/models/me.glb and set VITE_OWNER_MODEL=true in .env.local. Restart Vite. The model should include an animated perspective camera with a bound position track, a CameraAction clip longer than the last résumé stop, focus-0 or focus-start, then focus-1 through focus-3 and optionally focus-works. The current timeline stops at frames 50, 100 and 150. The next 50 frames cover gallery entrance and any remainder covers the first viewport of horizontal motion. Position the subject and camera together in world units and author their framing inside the asset. The runtime keeps the render camera active for postprocessing.

Use eye_left and eye_right transforms with centered pivots and forward-facing local +Z. Check the axes, clipping planes, visible scale, mobile framing, focus ranges, materials and name bindings in development. A malformed export falls back to the procedural rig. The procedural lids, hair, head and thread controllers apply to this generated model. To transfer them to an authored export, bind its own lid shapes and pivots and provide socket transforms for the glasses hinge and embroidered signature. View the asset summary in the development console. Refresh the hero and contact posters and the social cover before replacing the procedural version publicly. The current face and clothing are an original stand-in. Their features make no claim of likeness.

## The phone pickup

The contact scene uses the same WebGL canvas and camera. When the footer enters, the gallery uncovers the portrait from the top. Past 61% visibility the mixer advances ContactAction once over 2.62 seconds. CallDevice vibrates on a stand. A separate wrist approaches with an open grip. Fingers close before the phone lifts, swings out and settles at the ear. A separate neck bone carries the idle pivot. The head tilt, gaze, lip morph, sky, case highlight and focus shift follow the same normalized time. Below 39% visibility the take runs backward at 1.5×. Reversing again resumes at the current time. On a full exit the rig hides and resets. The regular 250-frame camera timeline is independent.

The hybrid rig in src/scene/handset.ts blends ten hand bones across palm, thumb and fingers. Its shoulder target advances, the sleeve follows a two-link elbow solve and the nails and band follow the finger joints. It is an authored interaction without general collision detection or continuous skin at the elbow. Mood selection in performance.ts prioritizes the incoming call over scroll, wink and pointer input. Use canvas data-mood, data-beat and data-call for inspection.

See [the optional Blender tools](../blender/README.md) for the editable front groom and GLB exporter. For a Blender upgrade, author an armature with clavicle, elbow pole, wrist twist and finger chains. Skin a continuous hand and sleeve, add corrective shapes for the bent elbow, cheek contact and smile, and constrain the phone to the palm after the grasp. Bake the constraints and the head motion into one uncompressed clip named ContactAction. Its first frame must be a neutral pose with the device hidden below frame. Keep its channels distinct from CameraAction and the live eye pivots. Match the current world scale, with the eyes about 0.69 units apart near Y=0 and facing +Z. Adjust frameCall in src/scene/contact.ts to the new face and phone coordinates. The duration is read from the clip. GLBs without that clip use the static contact image. Update those stills with approved art when switching models.

In development use /?pose=3.24&call=0.34#contact to review the screen check and call=1 for the final pose. Production ignores these parameters. After the page settles at the bottom, hide main, footer and .grain and capture 2140×1070 for public/contact.jpg and 1100×1100 for public/contact-mobile.jpg. Check both narrow and landscape crops. No phone number, dial action, microphone access or external service is involved.

## Art direction

The Curious Mind uses cream paper, cobalt, vermilion and ink, with yellow kept for the jacket and small accents. The handwritten title and eye sticker are SVGs in src/ui/Orbit.tsx. Compare development-only study=paper, butter or powder at a fixed pose. Project roles and questions come from Markdown. The diagrams use src/data/architecture.ts and the role-specific project descriptions supplied by Gaurav. In src/scene/Env.tsx a broad photographic key, sky fill and soft bounce light the portrait against a seamless blue sweep. Camera progress shifts the backdrop to warm paper and graphite. Contact uses a warm ivory ground with a butter reflection as the character answers. src/signature.ts supplies the original GP strokes for the masthead, the stitched jacket mark and the phone case. The favicon uses the same path. In src/scene/signal.ts a dashed length of thread travels from the glasses down to the embroidery during the Education to Internship transition and rewinds with the camera. The animated controller combines Idle, Curious, Focused, Surprised, Working, AnsweringPhone and ContactIdle. Full-quality rendering uses a stationary grain layer. On the adaptive path, FastLens combines uncorrelated grain with the optical effects. The UI colours and type scale are in src/styles.css.

Development accepts a fixed portrait clock in seconds for pose review. Compare /?pose=2.518, /?pose=2.588, /?pose=2.67 and /?pose=3.24 at the first résumé stop to inspect lid closure and reopening. Production ignores this parameter. To regenerate posters, load /?pose=3.24 from the Vite development server in Chrome, leave the cursor neutral and wait for canvas[data-ready] at frame zero. Hide main, footer and .grain, capture 2160×1080 as public/portrait.jpg and 1100×1100 as public/portrait-mobile.jpg. CSS crops these from the sides to match the camera. For public/cover.jpg use 1200×630, keep the hero, and hide header, .baseline, .scroll-cue and .explore. Retain the image filenames for the preloads.

## QA and static hosting

The tests use Python Playwright and installed Google Chrome. Install the Python playwright package if missing. Use --channel chromium with a Playwright Chromium installation. To test any running preview, supply its URL as the first argument.

```sh
python tests/smoke.py http://127.0.0.1:4173/ --out test-results/preview
python tests/subpath.py --out test-results/subpath
python tests/motion.py http://127.0.0.1:4173/
python tests/contact.py http://127.0.0.1:4173/
python tests/curiosity.py http://127.0.0.1:4173/
```

The subpath command starts a temporary server for dist/ only. The smoke tests save local JPGs and timing samples. The motion sample measures browser frame delivery during synthetic scroll and reports its renderer. Emulation cannot certify performance on a physical phone.

After content and deployment approval, host the contents of dist/ together, including licenses/. Relative paths support subdirectories. Use an HTTP server. Set the absolute social image URL, canonical URL and sitemap when a public domain is chosen. See ASSETS.md and ../../specs/PROGRESS.md for provenance and open items.

## Music

`src/knowledge/music.json` is the only source for artists, tracks and playlists. The homepage crate, On Repeat, the café record player and the café conversation all read it. Fill `note`, `favourite` and `playlists` only with the owner’s own words and choices. No audio file is stored. Spotify’s official player loads after the visitor asks for it. See `DIRECTORS_CUT_REVIEW/PHASE_7/MUSIC_CATALOGUE.md` and `AUDIO_ARCHITECTURE.md`.

## Phase 7 checks

From the repository root, serve the build and run every suite. Set `WORKERS=1` on a machine that is short of memory.

```sh
python DIRECTORS_CUT_REVIEW/PHASE_7/tests/serve.py app/web/dist 4181
python DIRECTORS_CUT_REVIEW/PHASE_7/tests/regress.py http://127.0.0.1:4181/ DIRECTORS_CUT_REVIEW/PHASE_7/regression/logs
```

## Production checks

Run npm ci from the lockfile on a clean machine, then npm run lint and npm run build. Run npm run preview -- --port 5195 --strictPort and in another terminal run python tests/release.py http://127.0.0.1:5195/ with Python Playwright and Chrome installed. The check simulates blocked browser storage, loads all seven destinations, checks for premature Spotify requests, exercises both guided interiors, follows the old gallery link and opens the three case studies.

Publish only dist after reviewing photo permissions and approved profile content. The public gallery includes full-resolution files that visitors can save. Keep the project root, local review archives and private imports outside the web root. Use HTTPS. Hosts supporting _headers can use the generated file. On other hosts configure its values as HTTP headers for every response, including nested pages and errors. The HTML policy alone cannot block framing. Verify the actual host with the same browser checks before announcing a release.

The café uses local curated answers. The experimental model provider is disconnected from the application. Review the external model origin, integrity, download consent and browser policy before enabling it.
