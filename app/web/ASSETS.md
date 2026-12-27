# Asset and code register

| File | Author and origin | Rights and changes |
| --- | --- | --- |
| public/licenses/LICENSE and NOTICE | [dayinji/sen-3d-resume at c9a9fe3](https://github.com/dayinji/sen-3d-resume/tree/c9a9fe373cde72c77ff7f2dabde17fb79dce89b3) | Original MIT text and exclusion notice, shipped verbatim. Code adaptations include app structure, hero motion, focus interpolation, mixer scrubbing, orbit, compositor, timeline, works track, store, Markdown parser, styles, entry point and lint/TypeScript config. |
| @fontsource/instrument-serif | Instrument Serif Project Authors | Roman and italic 400, Latin subset. SIL OFL 1.1 in public/licenses/instrument-serif.txt. |
| @fontsource-variable/dm-sans | DM Sans Project Authors | Variable upright. SIL OFL 1.1 in public/licenses/dm-sans.txt. |
| src/scene/portrait.ts, embroidery.ts, contact.ts, handset.ts, tailoring.ts, sculpt.ts, hair.ts, face.ts, eyes.ts, performance.ts, signal.ts, rig.ts, Env.tsx and src/ui/Orbit.tsx | Original portfolio art created for Gaurav Pawar | Parameterized face, eyelid shapes, gaze, cornea and hair shaders, secondary motion, woven textile pattern, instanced stitching and brushed hardware, wardrobe and GP monogram, phone on stand with a weighted hand, jointed sleeve and original ContactAction clip, thread path, drawn title, wink sticker and pencil strokes, studio backdrop shader, lighting and camera choreography. No likeness reference or third-party model. |
| public/portrait.jpg, public/portrait-mobile.jpg, public/contact.jpg, public/contact-mobile.jpg and public/cover.jpg | Original local browser captures from this app | Landscape and portrait stills and social cover. Regenerate after an art change. |
| src/signature.ts, public/mark.svg and public/works/*.svg | Original vector art for this portfolio | Favicon and editorial illustrations. The covers do not depict actual product screens. |
| public/works/anytimellm.jpg and public/works/zariya.jpg | Chrome captures of the owner-requested [AnytimeLLM](https://anytimellm.in/) and [Zariya](https://zariya.scootyloot.com/) public pages | Public marketing and sign-in screens as viewed on 17 December 2026. No sign-in or private data. The product designs remain with their respective owners. |
| src/data/architecture.ts and src/content/works/*.md | Original summaries for this portfolio | Based on the kit, [AnytimeLLM](https://www.anytimellm.in/), [Zariya README](https://github.com/code9099/ZARIYA-Team#readme) and [JanConnect README](https://github.com/code9099/janconnect#readme). Roles, architecture, technology stacks and outcomes supplied by Gaurav on 17 December 2026. Team results are labelled. No code or files from private repositories are included. |
| ../../specs/PROFILE.json | Owner-supplied personal information | Selected fields injected by vite.config.ts. Owner review required before public use. |

The original portfolio art is for this project. No separate third-party media licenses are needed for it. The upstream MIT license covers upstream code only. Keep the licenses directory with each build. It also contains the earlier Mansalva and Cormorant Upright notices. Local reference screenshots belong outside the application and must stay out of published assets.

## Curious Press edition

The live ink treatment, proofLayer shader, press layout, accents, jacket stripes, studio poses, animation timing, static fallback captures and generated poster design are original to this portfolio. The browser renders posters locally with the existing OFL fonts, GP signature and original portrait. No new external media, runtime service or typeface was added. The report's test evidence stays outside the site archive.

## Phase 7

- `src/music/Sleeve.tsx`, `sleeve.css` and the sleeve drawings in `src/verse/turntable.ts` are original typographic designs. They copy no album art, logo or photograph. Artist names identify the artists only.
- `src/verse/turntable.ts` is an original procedural record player. The needle and record sounds are synthesized in `src/audio.ts`.
- No commercial music, preview, lyric or artist image is stored. Playback is Spotify’s own embedded player, opened by the visitor.
- `public/portrait*.jpg`, `public/contact*.jpg` and `public/cover.jpg` were captured again from the current character.
- No package was added.
