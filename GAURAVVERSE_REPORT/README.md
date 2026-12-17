# The Gauravverse

The idea is an open studio. The homepage is the cover of a small press publication. The visitor guide takes you inside. A GP signature, hand-set serif titles, blue stationery, the jacket and a folded red-and-blue print recur in different rooms. The visitor moves from an introduction to a conversation, a reading break, an exhibition and a workbench.

## Tour

| Address | Art direction and interaction | Desktop | Phone |
|---|---|---|---|
| / | Original scroll portrait, focus sequences, projects and contact performance. Open Rooms beside Journey. | [Home](screenshots/home.jpg) | [Phone](screenshots/home-mobile.jpg) |
| /cafe/ | A first-person view across a timber table. Two cups, notebook and a pencil frame the dialogue. Ask a question or try one of the suggestions. | [Café](screenshots/cafe.jpg) | [Phone](screenshots/cafe-mobile.jpg) |
| /library/ | Warm shelves, a teal chair and an open volume. Select the lone orange spine on the upper shelf or use the accessible list. | [Library](screenshots/library.jpg) | [Phone](screenshots/library-mobile.jpg) |
| /achievements/ | Vermilion room and taped typographic exhibition prints. Select a category or open the story behind a result. | [Wall](screenshots/achievements.jpg) | [Phone](screenshots/achievements-mobile.jpg) |
| /work/ | Ultramarine workbench and laptop. Hover a project, scroll the exhibition or open an engineering case directly. | [Workshop](screenshots/work.jpg) | [Phone](screenshots/work-mobile.jpg) |

[Before](screenshots/before.jpg) · [Guide](screenshots/guide.jpg) · [Sip](screenshots/sip.jpg) · [Story](screenshots/milestone.jpg)

Recorded browser takes include [the café](recordings/cafe.webm), [the shelf](recordings/library.webm) and [the Workshop](recordings/work.webm). These are review recordings of the procedural experience. Recording can affect timing.

## Run and package

From `app/web` on a supported Node LTS with npm, run `npm ci` then `npm run dev -- --port 5192`. Open the printed local URL. Run `npm run lint` and `npm run build` for a checked static build. Serve `dist/` over HTTP using `npm run preview` or a directory-index server. The ZIP is the contents of dist. Extract and serve the whole directory. File URLs do not support the modules or GPU worker.

The checkpoint is `checkpoint/before-gauravverse` at `e5fdb19`. Work lives on `development/gauravverse`. No paid service, database, credential or public deployment is involved.

### Routing and rendering

Vite emits an index in each destination folder, rewrites entry assets one level up, and removes homepage portrait preloads there. The path helper resolves links relative to the hosting prefix. Static servers should redirect bare directories to their slash forms. Anchors give real navigation, refresh, Back and Forward. Native dialogs handle Escape. Story and book identifiers use hashes. The Workshop keeps the existing `#work/slug` contract with an initial scroll range to avoid a first-frame jump to the last case.

Only the current room mounts. Each route uses a separate dynamic import and the shared World builds the selected set. Three.js geometry, portrait and materials are shared code. The room renderer uses on-demand invalidation, a capped device pixel ratio, merged static finishes, warm bounce and fog. Hidden tabs stop scheduled draws. Reduced motion and unavailable WebGL use local desktop or phone plates from actual renders. WebGL context loss switches to a plate. Geometry, materials, textures, timers, listeners and model workers have teardown paths. The homepage keeps its own original pipeline.

### Character performance

The V2 head, jacket, hair, eyelids, eye shading, brow drive, breathing, nod and irregular blink controller come from the existing procedural portrait. An eye target and damped neck offsets layer on top. A seated composition uses a chair and desk or book stand to frame the bust. The café adds a bent sleeve and a moving forearm aligned between the elbow and cup-relative wrist. Cup, thumb and fingers share a transform. The raised pose and reverse path use eased motion. This is a procedural extension with a fixed elbow. Minor intersections can occur.

Greeting settles into AttentiveIdle. Input focus brings a Curious expression, typing drives Listening and an active question takes Thinking priority. Explaining, Smiling, Unsure and Goodbye cool down to idle. DrinkingCoffee starts only after sustained idle, with an eased return on interruption. Each cycle is 29 seconds. The arrival can be skipped. The reading performance scans the pages, looks up periodically, and reacts to a selection. The page pivots on the spine as a scene effect. The first six filtered books have physical shelf positions and all entries are accessible by title. Selection moves a book out and forward to a title plate, then opens the notes. Dismissal reverses its path.

This is a bust with staged seating and a modeled grip. No full-body skeletal acting, finger-driven page contact, glasses adjustment or speech synchronization is claimed. Blender and bpy were unavailable. For the next pass, use an owner-approved original mesh in Blender, add pelvis and seated-leg controls, FK/IK arms and finger chains, a constrained cup grip, a page-corner target and facial shapes. Bake separate seated idle, reach, sip, set-down, glance and turn clips to glTF. Preserve eye names and keep the procedural path for failed loads. Check collisions at both mobile and wide camera positions.

## Conversation and editorial sources

The Instant provider normalizes phrases, identifies a subject, resolves project-specific terms and consults the last response for follow-ups. Each returned passage has a stable ID, subject, label, link, verification and approval flags, and source. Related stories use IDs such as `bhashini` → `zariya` and `founder` → `anytimellm`. Unconfirmed details can be declined and redirected to Contact. This is a small keyword retriever. Ambiguous queries can retrieve a related passage or miss a record. The question is never interpreted as executable code. Dialogue stays in React memory and clearing or reloading drops it. There is no voice capture, analytics backend or external chat API.

Local AI is a separate explicit opt-in. Capability checks look for WebGPU, shader-f16 and reported device memory when available. The worker downloads the runtime and model, displays progress, and streams constrained completions. Questions are processed on-device. Model hosts receive ordinary asset requests. The prefix check and grammar restrict output to approved text variants with optional context. This limits expressive freedom and protects attribution. Unknown queries skip inference. Stop terminates an ongoing generation and restores Instant. A stalled model load, GPU error, invalid output or generation timeout also falls back. The scene targets 12 draws per second at DPR 1 during download and 0.75 during inference. Answer instantly resolves the current question through retrieval and releases the worker. GPU availability and browser cache space vary. HTTPS or localhost is needed.

### Editorial updates

* Update the public profile in `specs/PROFILE.json`. Vite selects fields explicitly. Project details come from the established work documents and `src/data/architecture.ts`. Keep curated answers in `src/knowledge/catalog.ts` consistent when roles or claims change.
* The approved wall inventory is `app/web/src/knowledge/archive.json`. The title holds the ranking. Optional fields include date, organizer, classification, contribution, learned, post, media, project and writing. Use [the review ledger](verification.md) for pending items and import instructions.
* Use [the book template](book.template.json) for `books.json`. Supply unique lowercase hyphenated IDs, ISO dates where known, a 1–5 rating or omit it, and one of Completed, Currently reading or Want to read. Use original notes and cleared cover assets only. The log is a blank prop outside the published catalog.
* Use [the post template](post.template.json) for `posts.json`. Kinds are post, writing, opinion and leadership. Use a public HTTPS source and specific search topics. Writing appears in the library. No reading history, literary writing, posts or personal opinions have been supplied for publication.
* Drafts belong outside the source tree. Mark both verified and approved true only after review. IDs are shared across collections. Never place private exports inside public directories.

### Asset and licensing manifest

All room geometry, colors, desk props, decorative prints, animated assemblies and rendered fallback plates were made here from project code. Existing homepage assets and cleared case material are reused. No third-party character, photograph, certificate or book contents were added. The existing reference MIT license and NOTICE remain in `public/licenses`, alongside font notices for DM Sans and Instrument Serif.

The optional worker uses [WebLLM](https://webllm.mlc.ai/docs/user/basic_usage.html) 0.2.89. Its Apache 2.0 license is included in `public/licenses/web-llm.txt`. The [SmolLM2-360M-Instruct model card](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) lists Apache 2.0. The browser requests the [MLC q4f16_1 conversion](https://huggingface.co/mlc-ai/SmolLM2-360M-Instruct-q4f16_1-MLC/tree/main) on demand. No weights are bundled. Allow approximately 250 MB plus runtime and browser storage. The package config estimates about 376 MB of VRAM for this variant, with additional usage for rendering and browser overhead.

## Verification

The checked static package is [gauravverse-static.zip](gauravverse-static.zip). The source remains in the repository.

| Experience | Desktop 1360 × 840 | Emulated phone 390 × 844 |
|---|---:|---:|
| Café | 30.5 | 24.7 |
| Library | 30.2 | 24.1 |
| Wall | 24.4 | 24.4 |
| Workshop | 30.3 | 24.4 |
| Existing homepage | 27.0 | 22.6 |

These are observed WebGL draw-bearing frames per second in single 3.4-second windows in local headless Chrome with SwiftShader allowed. Counts use distinct document timeline ticks containing a draw. Tests include animation and may include input-driven invalidations. They are neither GPU timings nor physical phone guarantees. See [raw measurements](performance.json).

A separate real WebGPU session at 1280 × 800 returned the approved AnytimeLLM stack in local generation mode. Instant ran at 30.3 fps, loading at 12.1, initial inference at 3.2 and the following response window at 10.3. The answer became visible by 23.4 seconds after submission and was confirmed complete by 27.1 seconds. This excludes model download. See [the observed answer](screenshots/local-mode.jpg) and [timings](model.json). A prior run exceeded a 12-second first-response test window. A separate local server retry was needed after a dropped stylesheet request. Following the measured run, inference DPR was lowered from 1 to 0.75 and an Instant override added. Its GPU performance was not remeasured. Startup remains a clear limitation. Keep Instant as the default.

- Production lint, TypeScript and Vite build passed. Desktop and touch-sized Chrome screenshots cover all five addresses. No model worker was requested during ordinary browsing.
- All 25 curated substring checks passed for the Instant provider. See [questions and exact answers](answers.json). These include refusals and follow-ups. They do not establish general conversational accuracy.
- Playwright exercised nested hosting, room navigation, page reload, browser Back, milestone → case links, the architecture switchboard, direct library hashes, actual 3D spine clicks at both sizes, keyboard submission and Escape, category and status filters, reduced motion, no WebGL, no WebGPU, mobile transcript, Stop and Clear. The delayed-worker control tests use a substitute to simulate waiting and errors separately from the real inference run.
- Existing homepage subpath smoke tests passed for live desktop and mobile, reduced motion and poster mode. The local development server also answered a café question and opened the library log.
- The review importer passed synthetic CSV tests. No owner export was ingested. Physical iOS, Safari, screen reader output, low-memory GPU behavior, populated shelves and long multilingual conversations still need field testing.

### Reproduce

Use Python 3.11+, Playwright for Python, installed Chrome and Pillow. After building, run the following from the kit root. The scripts serve only local build files and write new review evidence.

```sh
python GAURAVVERSE_REPORT/import_test.py
python GAURAVVERSE_REPORT/check.py prefix flow worker-controls
python GAURAVVERSE_REPORT/check.py screens
python GAURAVVERSE_REPORT/check.py acting
```

The optional command `python GAURAVVERSE_REPORT/check.py model` opts the test browser into the full model download. Run `python tests/subpath.py --quick` from app/web for the prior homepage regression suite.
