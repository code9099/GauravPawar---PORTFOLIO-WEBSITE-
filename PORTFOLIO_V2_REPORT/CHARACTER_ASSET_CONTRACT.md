# Portrait asset contract

## Iteration loop

1. Generate the classic or experimental mesh in portrait.ts. Both share the glasses, GP embroidery, clothing, arm, camera nodes and phone rig. The experimental path broadens the neck transition and fills the rear crown using the existing batched hair material.
2. face.ts fits two boundary rows to the lip curve, removes the bridge and welds outside the mouth. The interior has a recessed dark lining and a separate curved upper dental strip. The jaw drives the lower boundary, lower vermilion and chin. The new ears use a folded radial shell, with separate tragus detail. Nostril recesses use shallow sculpting and a dark inset.
3. facial.ts generates absolute positions and normals once. eyes.ts binds lid aperture, lash, crease and brow targets. Side names follow the existing eye nodes, Left on negative local X. Confirm side mapping before importing anatomical left/right labels.
4. In development, use [frontal pose](http://127.0.0.1:5192/?portrait=v2&pose=3.24&angle=0), [jaw](http://127.0.0.1:5192/?portrait=v2&pose=3.24&angle=15&jawOpen=1) or append a channel name and a value from 0 to 1. Pose freezes the performance clock. Damping and rendering can still settle.
5. Run check.py. The measurement test instantiates a separate rig, checks finite and nonempty position deltas and compares the union of channel names with app/blender/portrait_contract.py. Review the browser views before promotion.

## Owner-authored replacement

No Blender executable or bpy module was available. Retain app/blender/groom.py and export.py for the original artist workflow. Use a licensed original mesh with concentric lip and lid loops, jaw hinge, mouth bag, tongue, dental arches, clavicle, fitted jacket weights and grip corrective shapes. Author the 18 names listed in measurements.json. Preserve the 24 fps CameraAction and ContactAction tracks, animated perspective camera, eye_left, eye_right and focus transforms checked in export.py.

Export to review.glb outside the live asset tree. Run `python app/blender/portrait_contract.py app/blender/review.glb` for clip, transform and shape metadata checks. Synthetic valid and missing-channel dictionaries were tested. No real GLB was available. This check cannot judge deformation quality. Bind imported morph weights to the performance driver in a separate staging build before promotion. The current owner loader alone does not provide that adapter. Keep VITE_OWNER_MODEL disabled until parity is verified.
