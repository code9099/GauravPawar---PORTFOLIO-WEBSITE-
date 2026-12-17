# Character and animation

The procedural V2 sculpt is now the default. The previous facial construction remains available with ?portrait=classic. That switch only changes the portrait variant. The complete earlier site remains at db95a67.

## Portrait

- Reused the V2 lip boundary, mouth lining, 18 named facial targets, ear folds and cheek surfaces. New iris parallax shifts relative to the tear-film highlights. The glasses use ink-dark acetate and warm metal. Material-specific rim weighting separates woven fabric, skin and trim.
- The jacket has a richer yellow and paired blue stripes following the actual raglan panels. Reduced uniform hair glints and increased root occlusion. The tip shader responds to a damped angular impulse with a small residual motion. This is a light spring approximation.
- The print shutter captures the composited canvas before the GPU clears the frame. Three angles pair a wink, raised brow or thoughtful glance with separate ink palettes. The browser screens the cropped image into a 1080 × 1320 poster and places the title and drawn monogram. PNG generation stays local. Reduced motion and WebGL fallback use a still source and palette changes.

## Direction and interruption

| Trigger | Response | Limits |
| --- | --- | --- |
| Pointer, wake and idle | Filtered eye aim, slower head follow, breathing, small glances and irregular deterministic blinks | Idle demand rendering at 20 or 25 Hz. Hidden tabs and covered scenes skip idle updates. |
| Eye sticker | Delayed unilateral wink, cheek and nose motion | Cooldown, blink suppression and priority below contact and portrait capture. |
| Print portrait | Camera centers, settles and exposes once. Next pose cycles the editions. | Leaving the cover cancels a pending pose. Recognition on return has a short, eased nod. |
| Reveal the build | Ink sweeps across the face, hair and fabric. The eye-to-embroidery thread rewinds on reverse scroll. | Optional. The grid fades out before the last journey stop. |
| Work index | Pointer or focus pulls the gaze toward the selected line. | Reading controls remain independent of the canvas. |
| Contact | The clip owns the neck and prop. Eye targets use the handset's screen point in each eye's parent frame. | Action starts above 61% reveal and reverses below 39%. Leaving the scene resets it. |

## The 5.06-second phone take

The case vibrates in a fixed dock. Eyes move before the neck. The shoulder leads, the thumb opposes the fingers and the four fingers close at staggered times. During the pause near 1.94 s the case changes parent between coincident dock and grip transforms. Lift begins near 1.99 s. The wrist arcs around the face and the ear pose settles around 3.73 s. The brow, nod, smile and second line of type answer the visitor. Contact links remain usable during the take.

The animation mixer supplies sampled position and rotation tracks. A two-link solve drives the sleeve and wrist with bounded reach. The hand has skinned digits, nails and a ring. A small flex at lift and settle suggests grip pressure. The stand's world position stays fixed during the camera push. The full forward and reverse path is sampled in [kinematics.json](kinematics.json).

## Scope

No Blender or bpy was available, so this remains a procedural upper-body rig. The ear fit, cuff overlap and finger pressure are art-directed approximations. The continuity test does not prove collision-free contact. The mouth lining and upper dental strip are designed for small expressions. A fully authored skeleton, tongue, speech poses, muscle simulation, hand collision solver and cloth simulation are unimplemented.
