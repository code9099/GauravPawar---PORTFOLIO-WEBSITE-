# Verification log

Chrome 158 headless with Python Playwright on Windows. The production harness serves dist at a temporary loopback /portfolio/ URL. The report and test assets are outside dist. No external account or network API was exercised.

| Check | Outcome |
| --- | --- |
| TypeScript project build, Vite production build, ESLint | Passed. 625 transformed modules. |
| Director test | Passed. Checked cooldown, one exposure per request, interruption, priority, return recognition and quality recovery. Recognition begins at zero weight and rises on the next tick. |
| Browser gallery and contact smoke | Four passes on development and four on the nested production build. Live 1440 × 900 and 390 × 844, 390 reduced motion and 1440 without WebGL. Includes section stops, controls, focus, case studies, links, responsive overflow and return navigation. |
| Studio and history | Passed on production. Saved three 1080 × 1320 PNGs. Verified motion preference after reload, still print, handoff selector, Back, Forward, Next, direct JanConnect entry and chapter navigation to contact. A test matcher originally assumed no query string, so the corrected test compares location.hash. |
| Physical continuity | Forward and reverse sample pass. 1,013 positions, seven states, zero stand drift and maximum adjacent screen displacement 0.0231 scene units or less. Arm length error under 1e-12. No collision test. |
| Contact playback | Desktop and mobile passed entry, partial reversal, hold, release, replay, gallery arrow keys and contact link checks. The old five-second window ended before the new clip finished. A seven-second sample measured 5.05 s from lift state entry to hold on both viewports. The duration assertion covers the revised clip. |
| Visual iteration | Browser studies, development poses and interactive captures at widths including 320, 390, 768, 1280 and 1440. Selected intermediate frames inspected in all four recordings. Recordings are 25 fps and include browser startup. |
| Offline viewer | All 15 images loaded, four video elements reported dimensions, and the keyboard slider moved the comparison boundary. |
| Archive | CRC, entry references, mandatory licenses and byte equality to public assets checked by package_site.py. |

## Reproduce

From app/web run `npm.cmd run build`, `npm.cmd run lint` and `node --experimental-strip-types tests/direction.mjs` on the tested Node 22.16 installation. From the kit root run `python CREATIVE_OVERHAUL_REPORT/production.py interaction smoke contact curiosity`.

For the development suite start Vite on 5192. Run `python CREATIVE_OVERHAUL_REPORT/check.py measure rig video` and `python CREATIVE_OVERHAUL_REPORT/frames.py`. The first requires Chrome and Python Playwright with recording support. The latter uses OpenCV and NumPy to create frame sheets. review.py accepts layouts such as `390x844,fixed,home,works`. posters.py regenerates public fallback JPEGs. These commands replace the corresponding evidence. Run studies.py against its study checkpoint only.

No formal accessibility certification, multi-browser matrix, field performance study or deployment test is claimed.

## Final small-screen correction

The production curiosity test identified a 40 px wide GP home link at 360 px. Increased the minimum hit area to 44 × 44, then rebuilt and ran lint. The production rerun passed all seven contextual moods, clipboard success and denial, target sizing at widths 360, 390, 768, 1366, 1440 and 1920, simulated context loss, direct contact and rapid re-entry. The other smoke captures precede this CSS-only minimum width adjustment.
