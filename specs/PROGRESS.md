# The Curious Mind

The Director's Cut includes the interactive portrait, Memory Wall, Coffee Shop, Library, Engineering Workshop and three project case studies. The website runs from app/web. See its README for build instructions, browser checks and the 27-suite regression runner.

Only public profile fields and assets intended for the website belong in this release. Keep source photographs, import data, local review evidence and deployment packages outside Git. Publication and host-specific checks are separate from the source release.

## Career profile update

The professional review, generated résumé, homepage journey link, Workshop shortcut and café knowledge now share the public experience records in `PROFILE.json`. The approximately 1.5-year duration is the owner's overall hands-on development estimate, not 1.5 years of full-time employment. DPU is an ongoing three-month internship; TeslaLab duration is owner-reported and its linked public pull request is merged. Rocket.Chat and Oppia activity is owner-reported without independently confirmed pull requests. BHASHINI remains hackathon recognition, separate from employment and Zariya's AWS event. No partner relationship is asserted.


Verification: npm ci, npm run typecheck, npm run lint and npm run build passed in a reconstructed source checkout with the assets needed by the career review; the build warned about two omitted contact poster files in that test checkout (unchanged in the repository). A Chromium headless-shell run of `tests/career_profile.py` passed at 1280×800 and 390×844. Nine café retrieval cases passed via Vite SSR. Full 3D rooms, physical devices and production deployment were not tested in this pass.
