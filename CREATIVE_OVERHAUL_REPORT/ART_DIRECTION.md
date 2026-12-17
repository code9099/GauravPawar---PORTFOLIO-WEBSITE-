# The Curious Press

I treated The Curious Mind as an illustrated publication with a live sitter. The same hand-drawn GP mark appears in the masthead area, in stitches on the jacket, on the phone and on the visitor's print. A circular field of cobalt behind the portrait returns in vermilion when the call connects. Paper edges on mobile keep the type independent of the face. There is no introductory loading gate.

## Three browser studies

Rendered at 1280 × 800 on the Three.js portrait. These are actual in-browser studies from commit 63ffd2c. Run studies.py at that checkpoint with the development server on port 5192 to reproduce the source variants.

| Direction | What worked | What I changed or rejected |
| --- | --- | --- |
| [Print studio](screenshots/press.png) | The yellow coat separates clearly from cobalt. Italic type, a flat disc and a three-dimensional face make a distinctive silhouette. | The first rule crosses the hair and the stamp touches the name. Remove the rule, adjust the spacing, design a distinct mobile paper edge and make a real print. |
| [Film titles](screenshots/film.png) | Amber backlight sets a quiet mood. Offset serif credits give a strong reading order. | The dark jacket loses detail. The letterbox occupies valuable space on narrow screens. The vocabulary feels too much like a film trailer. |
| [Field notebook](screenshots/folio.png) | Bold all-caps and mustard paper read quickly. | The diagonal division competes with the silhouette and tape interrupts the negative space. Transfer physical paper into the project spreads instead. |

## Where to look

- [Earlier hero](screenshots/before.png) and [new hero](screenshots/home-1440.png). The red sticker still winks. The new portrait button asks the sitter for a pose.
- [Earlier mobile](screenshots/before-mobile.png) and [mobile cover](screenshots/home-390.png). The type sits on a torn sheet instead of a gradient over the jacket.
- [The portrait surface](screenshots/layer-1280.png) and [jacket](screenshots/focus-2-1280.png). The same switch reveals both. This parameter-space grid moves with the actual character. It illustrates surface construction and does not show individual triangles or bones.
- [AnytimeLLM](screenshots/panel1-1440.png), [Zariya](screenshots/panel2-1440.png) and [JanConnect](screenshots/panel3-1440.png). The questions lead into original print illustrations. An illustrated plate is distinct from the public product captures in the case studies.
- [Earlier contact](screenshots/before-contact.png) and [mobile answer](screenshots/call100-390.png). The opening blue field returns in red as a visual reply.

## Revisions from review

Mobile work initially had a teal cast. A negative component in the background shader could reach a fractional power and contaminate the bloom pass. Clamping display values restored the skin color. I also rounded the sleeve cap, moved a white sparkle away from the cheek, added breathing room at tablet widths, replaced the mobile call gradient, separated the static journey from the hero poster and held the title out during photo reframing.
