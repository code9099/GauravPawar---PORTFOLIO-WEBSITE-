# Engineering notes and license record

## Implemented

The build uses the existing React, Vite, Three.js, R3F, Framer Motion and postprocessing stack. No dependency changes. The scene loads separately from the HTML controls. The production entry is 123.30 kB gzip and the scene chunk is 112.23 kB gzip, before vendor modules. The static ZIP contains 31 files, 1,697,926 bytes. [Checksum](package.txt).

- director.ts arbitrates portrait capture, call, chapter, blink, wink, idle and return. performance.ts blends pose channels. Scene.tsx retains the authoritative scroll mixer, per-eye aim, projection and focus, and hands budget sampling to quality.ts. The quality controller ignores intentionally idle time, cuts resolution below 42 FPS and requires sustained headroom before restoration. No quality upgrades during a take.
- contact.ts and handset.ts coordinate the neck, tracked device and dock/grip transforms. proofLayer.ts renders a UV grid directly on the deforming geometry. Press.tsx owns the print dialog. proof.ts uses an offscreen 2D canvas only at shutter time. The static route works without WebGL.
- Works.tsx uses a native dialog, browser history and named fragments such as #work/anytimellm. Opening adds a history entry and next-project replaces it. The close action returns to the gallery. The inactive index is inert and inactive spreads leave sequential keyboard navigation. The architecture steps retain accessible button states. The additional AnytimeLLM switchboard illustrates routing choices using reviewed facts. It sends no messages and does not simulate model output.
- UI changes include the chapter menu, new responsive layouts, retained focus cues, motion preference storage and no-script email. The owner profile, employer disclosure limit and team attributions remain intact. [Implementation paths](changed-files.txt).

## Performance

Same 6.5 second cosine scroll and draw instrumentation as the prior V2 review. Chrome headless developer build, 1× DPR, economy rendering. Counted WebGL draw-bearing animation ticks rather than empty callbacks. This measures CPU submission cadence, not GPU completion or physically displayed frames.

| View | FPS | p95 interval | Mean draw calls |
| --- | ---: | ---: | ---: |
| Prior V2 at 1280 × 800 | 58.46 | 17.4 ms | 54.21 |
| Press at 1280 × 800 | 58.01 | 17.0 ms | 55.23 |
| Press at 390 × 844 | 59.23 | 16.8 ms | 56.25 |

[Raw measurements](measurements.json). 86 meshes, 151,216 instanced triangles, 21 morph meshes, 18 named channels. The previous V2 inventory was 84 meshes and 149,864 triangles. Counts include hidden geometry. One run per case, no significance claim. [Production smoke metrics](production.json) include a 2,776 ms desktop LCP under concurrent browser work and 572 ms mobile LCP. These are loopback observations and do not establish real hosting performance. Peak observed CLS was 0.00976. Full optical quality on physical mobile GPUs, long thermal behavior, Safari and Firefox remain unverified.

## Rights

The [asset register](../app/web/ASSETS.md) records authorship and source URLs. The package includes the upstream [MIT license](../app/web/public/licenses/LICENSE) and [exclusion notice](../app/web/public/licenses/NOTICE). No upstream personal model or imagery. Instrument Serif and DM Sans retain OFL notices. All new artwork, camera work and shader effects are local. The existing AnytimeLLM public product page and Zariya sign-in captures retain their owners' rights. JanConnect uses an original illustration. No private data, paid assets, cloud API or public deployment.
