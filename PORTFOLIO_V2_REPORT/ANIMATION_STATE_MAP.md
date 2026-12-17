# Animation map

The existing scene clock and scroll mixer remain authoritative. Reduced motion and unsupported rendering retain their original fallback paths. A frozen development pose is for inspection only.

- performance.ts eases the active mood, smile amount and wink pulse. The facial driver resolves smileLeft and smileRight with different strengths. Each corner also raises the adjacent cheek. cheekSquintLeft and cheekSquintRight add malar lift and feed the lower lids.
- squintLeft and squintRight reduce the opening from both margins. blinkLeft and blinkRight progressively suppress squint as the lids close. The gaze shader still samples the eye pivots.
- browInnerUp acts on both medial ends. browOuterUpLeft, browOuterUpRight, browDownLeft and browDownRight weight the arch differently along its length.
- noseWrinkleLeft and noseWrinkleRight lift the nasal wings during a wink. jawOpen follows strong smiles at low amplitude. mouthPucker compresses and projects the lips. mouthFunnel narrows and separates them. These last two are inspection poses only.
- Development overrides replace the requested channel value. Other channels keep their contextual defaults. Set related weights to zero for isolation. Lip combinations lack sculpted corrective shapes.

No new gesture queue, blink scheduler or prop ownership controller is present.
