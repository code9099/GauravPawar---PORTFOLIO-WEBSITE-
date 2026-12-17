# The Curious Press · Gaurav Pawar

Open [the review viewer](index.html) in a browser for a draggable comparison and four recordings. [Run the local site](http://127.0.0.1:5192/) while the Vite server is active. The [static archive](../app/curious-press-static.zip) contains the deployable files at its root. Serve the extracted folder over HTTP. It needs no application server.

## Try it

1. Click the red eye stamp. Then choose **Print portrait**. Save the print or cycle through the three poses. No camera permission or upload is involved.
2. Open **Journey**, choose **Reveal the build** and scroll from the glasses to the jacket. The surface lines track the live deforming mesh. **Restore ink** returns to the original material.
3. Use **Work** to open AnytimeLLM immediately. Under **How it works**, compare Stock check, Return policy and Unclear request. Try the gallery rail's arrow keys. Each case study has a shareable hash. The direct route for the flagship is [#work/anytimellm](http://127.0.0.1:5192/#work/anytimellm).
4. Open **Contact** and let the call finish. Reverse partway or leave and return. Email, copy and social controls do not wait for the animation.

## Evidence

- [Creative direction and three browser studies](ART_DIRECTION.md)
- [Character, animation inventory, interaction mechanics and limitations](CHARACTER_AND_MOTION.md)
- [Engineering changes, measurements and licensing](ENGINEERING.md)
- [Test results](TESTS.md) and [changed files](changed-files.txt)
- [Before and after](proof.png) · [Desktop](desktop.png) · [Mobile](mobile.png) · [Fallbacks](fallback.png) · [Prints](prints.png)
- [Studio](recordings/studio.webm) · [Desktop call](recordings/phone.webm) · [Mobile call](recordings/mobile-phone.webm) · [Rapid reversal](recordings/reverse.webm)

PNG studies and named pose captures document development iterations. Resolution-prefixed JPEGs in screenshots are the packaged smoke-test captures. The recordings start at navigation and include startup. The review page seeks closer to the action.

## Checkpoints and recovery

All changes live on development/curious-press. Main remains at 2f2a11a. The pre-overhaul checkpoint is db95a67 on checkpoint/pre-overhaul. The three studies are at 63ffd2c. The print interaction is at c7a4bd9. The main overhaul is at 95dc462. The following commit delivers the final small-screen GP target adjustment, report, tests, license register and archive.

To inspect the old site, first preserve any local edits. From the kit root run `git switch checkpoint/pre-overhaul`, then from app/web run `npm.cmd run dev -- --port 5192` if the server is stopped. Return with `git switch development/curious-press`. Avoid editing the checkpoint branch. The original app/gaurav-pawar-static.zip is untouched. No reset or force push is required.

## Remaining scope

The production features above are implemented. The two rejected art directions are studies only. The character still uses the original procedural rig. No standalone Blender character, biometric likeness, sound, hardware camera, live messaging demo, public deployment or new hosting is included. Browser-emulated mobile tests do not validate physical device thermals or touch feel.
