"""Build a free editable Blender groom from the real front-lock guides.
Run from Blender in background mode, or use Python --check to audit the data.
"""
import ast
import math
from pathlib import Path
import re
import sys

here = Path(__file__).resolve().parent
source = here.parent / "web/src/scene/hair.ts"


def guides():
    # Read only literal authored curves. Never evaluate application code.
    for line in source.read_text(encoding="utf-8").splitlines():
        match = re.fullmatch(r"  lock\((\[\[.*?\]\]),([.\d]+)(?:,([.\d]+))?.*\)", line)
        if not match:
            continue
        points = ast.literal_eval(match[1])
        assert len(points) >= 3 and all(len(p)==3 for p in points)
        yield points, float(match[2]), float(match[3] or ".61")


def build(output):
    import bpy
    if output.exists():
        raise FileExistsError(output)
    # Isolated scene leaves the active .blend and artist collections intact.
    scene = bpy.data.scenes.new("Curious Mind Groom")
    bpy.context.window.scene = scene
    mat = bpy.data.materials.new("Espresso")
    mat.diffuse_color = (.028, .019, .015, 1)
    mat.roughness = .63
    for index, (points, width, flat) in enumerate(guides()):
        curve = bpy.data.curves.new(f"Guide {index:02}", "CURVE")
        curve.dimensions = "3D"
        curve.resolution_u = 6
        curve.bevel_depth = width * math.sqrt(flat)
        curve.bevel_resolution = 2 if width > .05 else 1
        curve.use_fill_caps = True
        curve.materials.append(mat)
        # A tapered lock plus lower-radius wisps. Z up in the DCC.
        for strand in range(3 if width > .065 else 1):
            spline = curve.splines.new("BEZIER")
            spline.bezier_points.add(len(points)-1)
            for j, ((x,y,z),point) in enumerate(zip(points,spline.bezier_points)):
                t = j/(len(points)-1)
                taper = max(.008, math.sin(math.pi*t))**.63
                lift = width*taper*strand*.62
                point.co = (x+.35*lift*math.sin(t*6+index),-z-lift*.47,y+lift)
                point.radius = taper*(1 if not strand else .052)
                point.handle_left_type = point.handle_right_type = "AUTO"
        obj = bpy.data.objects.new(curve.name, curve)
        scene.collection.objects.link(obj)
    bpy.ops.wm.save_as_mainfile(filepath=str(output),copy=True)


if __name__ == "__main__":
    count = len(list(guides()))
    assert count >= 30, "Guide source changed"
    print(count, "editable lock guides")
    if "--check" not in sys.argv:
        build(here / "groom.blend")
