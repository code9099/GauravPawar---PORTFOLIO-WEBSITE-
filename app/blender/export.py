"""Export and check an artist-authored character. Never overwrite live assets."""
from pathlib import Path
import json
import struct
import sys


def validate(path):
    with path.open("rb") as f:
        magic, version, total, size, kind = struct.unpack("<4sIII4s", f.read(20))
        if (magic, version, kind) != (b"glTF", 2, b"JSON") or total != path.stat().st_size:
            raise ValueError("Expected a GLB 2.0 file")
        model = json.loads(f.read(size))
    names = {n.get("name") for n in model["nodes"]}
    required = {"eye_left","eye_right","focus-0","focus-1","focus-2","focus-3","focus-works"}
    if required - names:
        raise ValueError(f"Missing transforms {required - names}")
    if not model.get("cameras") or not model.get("skins"):
        raise ValueError("Include the animated camera and skin")
    clips = {a["name"]:a for a in model["animations"]}
    targets = []
    for name in ["CameraAction","ContactAction"]:
        clip = clips[name]
        duration = max(model["accessors"][s["input"]]["max"][0] for s in clip["samplers"])
        if duration < (249.9/24 if name=="CameraAction" else 1):
            raise ValueError(f"{name} too short")
        targets.append({(c["target"]["node"], c["target"]["path"]) for c in clip["channels"]})
        print(name, duration, "seconds")
    if targets[0] & targets[1]:
        raise ValueError("Two clips drive the same property")
    if any("uri" in image for image in model.get("images", [])):
        raise ValueError("Embed textures in the GLB")
    return model


def export():
    import bpy
    target = Path(__file__).resolve().with_name("review.glb")
    if target.exists():
        raise FileExistsError(target)
    scene = bpy.context.scene
    if scene.render.fps / scene.render.fps_base != 24:
        raise ValueError("Use 24 fps")
    bpy.ops.export_scene.gltf(filepath=str(target), export_format="GLB",
        export_cameras=True, export_animations=True, export_skins=True,
        export_force_sampling=True, export_animation_mode="NLA_TRACKS",
        export_yup=True, export_draco_mesh_compression_enable=False)
    validate(target)


if __name__ == "__main__":
    if "--check" in sys.argv:
        validate(Path(sys.argv[sys.argv.index("--check")+1]))
    else:
        export()
