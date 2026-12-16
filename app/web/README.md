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

- Scroll down and back, or use Résumé, Explore work and Contact. The masthead uses Gaurav’s custom GP signature and the portrait sits on a dusty blue studio backdrop. Cursor motion drives parallax, a small camera orbit and bounded eye movement beneath the animated eyelids. Touch skips cursor tracking.
- Each résumé item in src/data/focusPoints.ts defines its anchor and camera framing. A paused Three mixer drives the same 24 fps timeline for procedural and imported rigs. The desktop and phone presets use different pixel budgets. The procedural character breathes between camera moves. When the camera settles the visible portrait requests 25 frames per second on desktop or 20 in compact mode. Blinks and input wake full-rate rendering. Hidden tabs, open dialogs and the fully covered gallery suspend the idle loop.
- Jump among projects using the numbered controls. With a control focused, Left, Right, Home and End move along the strip. Open a case study from the index or the horizontal strip. A fine ring around Close tracks reading progress. Next project cycles through the gallery. Tab and Shift+Tab stay inside the open dialog. Escape, the close button or a backdrop click returns to the trigger.
- Motion off or a system reduced-motion preference selects a static portrait and vertically stacked work. A missing WebGL2 context, missing float color attachments, failed scene import or context loss leaves a poster and usable HTML.

## Replacing the character

Use only an approved owner model. Put an uncompressed, self-contained export in public/models/me.glb and set VITE_OWNER_MODEL=true in .env.local. Restart Vite. The model should include an animated perspective camera with a bound position track, a CameraAction clip longer than the last résumé stop, focus-0 or focus-start, then focus-1 through focus-3 and optionally focus-works. The current timeline stops at frames 50, 100 and 150. The next 50 frames cover gallery entrance and any remainder covers the first viewport of horizontal motion. Position the subject and camera together in world units and author their framing inside the asset. The runtime keeps the render camera active for postprocessing.

Use eye_left and eye_right transforms with centered pivots and forward-facing local +Z. Check the axes, clipping planes, visible scale, mobile framing, focus ranges, materials and name bindings in development. A malformed export falls back to the procedural rig. The procedural lids, hair, head and thread controllers apply to this generated model. To transfer them to an authored export, bind its own lid shapes and pivots and provide socket transforms for the glasses hinge and embroidered signature. View the asset summary in the development console. Refresh the hero and contact posters and the social cover before replacing the procedural version publicly. The current face and clothing are an original stand-in. Their features make no claim of likeness.

## The phone pickup

The contact scene uses the same WebGL canvas and camera. When the footer enters, the gallery uncovers the portrait from the top. Past 61% visibility the mixer advances ContactAction once over 2.05 seconds. The grip rolls the screen toward the eyes, swings out, then settles at the ear. A separate neck bone carries the idle pivot. The head tilt, gaze, lip morph, sky, case highlight and focus shift follow the same normalized time. Below 39% visibility the take runs backward at 1.5×. Reversing again resumes at the current time. On a full exit the rig hides and resets. The regular 250-frame camera timeline is independent.

The custom rig in src/scene/handset.ts uses rigid pieces on grip, shoulder and wrist bones and a two-link arm solve. Fingers are sculpted around the case in a fixed grip. The prop begins below frame in the hand. No physical pocket, grasp simulation or independently skinned fingers are present.

For a Blender upgrade, author an armature with clavicle, elbow pole, wrist twist and finger chains. Skin a continuous hand and sleeve, add corrective shapes for the bent elbow, cheek contact and smile, and constrain the phone to the palm after the grasp. Bake the constraints and the head motion into one uncompressed clip named ContactAction. Its first frame must be a neutral pose with the device hidden below frame. Keep its channels distinct from CameraAction and the live eye pivots. Match the current world scale, with the eyes about 0.69 units apart near Y=0 and facing +Z. Adjust frameCall in src/scene/contact.ts to the new face and phone coordinates. The duration is read from the clip. GLBs without that clip use the static contact image. Update those stills with approved art when switching models.

In development use /?pose=3.24&call=0.34#contact to review the screen check and call=1 for the final pose. Production ignores these parameters. After the page settles at the bottom, hide main, footer and .grain and capture 2140×1070 for public/contact.jpg and 1100×1100 for public/contact-mobile.jpg. Check both narrow and landscape crops. No phone number, dial action, microphone access or external service is involved.

## Art direction

Blue Hour uses dusty blue, mist, warm ivory, deep ink and terracotta. In src/scene/Env.tsx a broad photographic key, sky fill and soft bounce light the portrait against a seamless blue sweep. Camera progress shifts the backdrop to warm paper and slate. Contact uses a warm ivory ground with a soft terracotta reflection as the character answers. src/signature.ts supplies the original GP strokes for the masthead, the stitched jacket mark and the phone case. The favicon uses the same path. In src/scene/signal.ts a dashed length of thread travels from the glasses down to the embroidery during the Education to Internship transition and rewinds with the camera. Camera distance, gaze, blinks, breathing and the independent ContactAction clip are unchanged. Full-quality rendering uses a stationary grain layer. On the adaptive path, FastLens combines uncorrelated grain with the optical effects. The UI colours and type scale are in src/styles.css.

Development accepts a fixed portrait clock in seconds for pose review. Compare /?pose=2.518, /?pose=2.588, /?pose=2.67 and /?pose=3.24 at the first résumé stop to inspect lid closure and reopening. Production ignores this parameter. To regenerate posters, load /?pose=3.24 from the Vite development server in Chrome, leave the cursor neutral and wait for canvas[data-ready] at frame zero. Hide main, footer and .grain, capture 2160×1080 as public/portrait.jpg and 1100×1100 as public/portrait-mobile.jpg. CSS crops these from the sides to match the camera. For public/cover.jpg use 1200×630, keep the hero, and hide header, .baseline, .scroll-cue and .explore. Retain the image filenames for the preloads.

## QA and static hosting

The tests use Python Playwright and installed Google Chrome. Install the Python playwright package if missing. Use --channel chromium with a Playwright Chromium installation. To test any running preview, supply its URL as the first argument.

```sh
python tests/smoke.py http://127.0.0.1:4173/ --out test-results/preview
python tests/subpath.py --out test-results/subpath
python tests/motion.py http://127.0.0.1:4173/
python tests/contact.py http://127.0.0.1:4173/
```

The subpath command starts a temporary server for dist/ only. The smoke tests save local JPGs and timing samples. The motion sample measures browser frame delivery during synthetic scroll and reports its renderer. Emulation cannot certify performance on a physical phone.

After content and deployment approval, host the contents of dist/ together, including licenses/. Relative paths support subdirectories. Use an HTTP server. Set the absolute social image URL, canonical URL and sitemap when a public domain is chosen. See ASSETS.md and ../../specs/PROGRESS.md for provenance and open items.
