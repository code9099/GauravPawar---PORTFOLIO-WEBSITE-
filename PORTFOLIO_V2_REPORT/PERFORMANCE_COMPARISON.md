# Phase 1 measurements

Chrome headless, same machine and browser process, separate page contexts, Vite development, 1280 × 800 CSS and internal pixels, default DPR 1. Both finished in adaptive economy mode. Each pass starts 3.5 seconds after canvas readiness and moves down four viewport heights and back over 6.5 seconds. [Captured metrics](measurements.json)

| Metric | Classic | Candidate |
| --- | ---: | ---: |
| Meshes | 80 | 84 |
| Instanced triangle total | 144,048 | 149,864 |
| Meshes with morph targets | 15 | 21 |
| Mean WebGL draws per sampled frame | 50.28 | 54.21 |
| Frames with draw submissions | 384 | 378 |
| Submission cadence, FPS | 59.39 | 58.46 |
| p95 interval, ms | 17.2 | 17.4 |

The harness groups WebGL2 array and element draws, including instanced calls, by browser animation tick. It excludes empty ticks and trims the boundary samples. This measures submitted work. GPU completion and display presentation were not measured. Triangle totals describe rig inventory including hidden objects. The lining, teeth, nose and ear surfaces increase work. Shape attributes also use memory. The additional 5,816 triangles cost about 4% in inventory. A single paired run cannot establish a statistically meaningful slowdown.

The earlier audit used browser callbacks and reported 60 FPS and 17 ms p95. Its 1.24 s LCP and 2.94 s readiness are historical only. Neither startup nor full-quality device performance is established here. The production Scene chunk grew from the prior recorded 106.81 kB gzip to 109.05 kB. No new downloaded character assets.
