"""Paints the livery from the baked surface positions and exports the model.

    python livery.py WORKDIR FONT.ttf        (after model.py; FONT is Archivo, OFL)

Writes WORKDIR/raw.glb and WORKDIR/shadow.png.
"""
import os, sys
import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

WORK, FONT = sys.argv[-2:]
bakes = np.load(os.path.join(WORK, "bakes.npz"))
X, Y, Z = (bakes["position"][..., i] for i in range(3))
N = bakes["normal"] * 2 - 1
SIDE = np.abs(Y)
SIZE = X.shape[0]
PEARL, EMERALD, INK = np.array([206, 212, 210.0]), np.array([10, 104, 76.0]), np.array([16, 26, 23.0])
CARBON = np.array([30, 33, 34.0])

colour = np.ones((SIZE, SIZE, 3), np.float32) * PEARL.astype(np.float32)
weave = np.zeros((SIZE, SIZE), np.float32)  # where the carbon shows
AA = 0.0015  # metres an edge is softened over, about one texel


def below(value, edge):
    return np.clip((edge - value) / AA + 0.5, 0, 1)


def curve(points):
    xs, ys = zip(*sorted(points))
    return np.interp(X, xs, ys)


def paint(mask, tint):
    colour[:] = colour * (1 - mask[..., None]) + tint * mask[..., None]
    weave[:] = weave * (1 - mask)


def bare(mask):
    colour[:] = colour * (1 - mask[..., None]) + CARBON * mask[..., None]
    weave[:] = np.maximum(weave, mask)


def text(words, height, width=125, weight=850, slant=0.0, spacing=0.0):
    font = ImageFont.truetype(FONT, 400)
    font.set_variation_by_axes([weight, width])
    pad, x = 60, 60
    image = Image.new("L", (400 * len(words) + 400, 620))
    draw = ImageDraw.Draw(image)
    for ch in words:
        draw.text((x, 60), ch, 255, font=font)
        x += draw.textlength(ch, font=font) + spacing * 400
    if slant:
        image = image.transform(image.size, Image.AFFINE, (1, slant, -slant * 300, 0, 1, 0), Image.BICUBIC)
    image = image.crop(image.getbbox())
    return np.asarray(image, np.float32) / 255, height / image.height


def stamp(art, scale, u, v, where, tint):
    """Puts art centred on u = v = 0, u to its right and v up, both in metres."""
    h, w = art.shape
    px, py = u / scale + w / 2, h / 2 - v / scale
    inside = where & (px >= 0) & (px < w - 1) & (py >= 0) & (py < h - 1)
    soft = np.asarray(Image.fromarray((art * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(AA / scale / 2.6)), np.float32) / 255
    mask = np.zeros_like(u)
    mask[inside] = soft[py[inside].astype(int), px[inside].astype(int)]
    paint(mask, tint)


FRONT_WING = ((X > 1.93) & ((SIDE > 0.155) | (Z < 0.235))) | ((X > 1.7) & (SIDE > 0.4))
REAR_WING = (X < -2.40) & (Z > 0.44)
BODY = ~FRONT_WING & ~REAR_WING
MIRROR = (X > 0.27) & (X < 0.40) & (SIDE > 0.435) & (Z > 0.757)

# Bodywork: pearl over carbon, parted by one line from the nose to the tail.
line = curve([(2.8, 0.235), (2.2, 0.300), (1.4, 0.395), (0.75, 0.440), (0.35, 0.455), (0.0, 0.425), (-0.6, 0.440), (-1.3, 0.475), (-1.9, 0.500), (-2.4, 0.52)])
lower = np.where(BODY, below(Z, line), 0)
band = np.where(BODY, below(Z, line + 0.016), 0)
paint(np.clip(band - lower, 0, 1), EMERALD)
bare(lower)
# The tail fades out of pearl in an emerald sweep, and the gearbox stays bare.
sweep = X + 0.55 * (Z - 0.6)
tail = np.where(BODY, below(sweep, -1.86), 0)
paint(np.where(BODY, below(sweep, -1.79), 0) * (1 - lower), EMERALD)
bare(tail)
# Halo, cockpit surround and the lid round the opening.
halo = BODY & (((X > 0.02) & (X < 0.75) & (Z > 0.742) & (SIDE < 0.32)) | ((X > -0.42) & (X <= 0.02) & (Z > 0.868)) )
bare(np.where(halo & ~MIRROR, 1.0, 0))
bare(np.where(BODY & (X > -0.47) & (X < 0.72) & (SIDE < 0.34) & (np.abs(Z - 0.7253) < 0.012) & (N[..., 2] > 0.95), 1.0, 0))
# Inside of the airbox.
bare(np.where(BODY & (X > -0.92) & (X < -0.475) & (Z > 0.92) & (SIDE < 0.075) & (N[..., 1] * Y + N[..., 2] * (Z - 1.0) < 0), 1.0, 0))
# Inside of the side intakes.
bare(np.where(BODY & (X > -0.35) & (X < 0.12) & (Z > 0.38) & (Z < 0.70) & (SIDE > 0.27) & (SIDE < 0.70)
              & (N[..., 1] * (Y - np.sign(Y) * 0.49) + N[..., 2] * (Z - 0.55) < 0), 1.0, 0))
paint(np.where(MIRROR, below(Z, 0.785), 0), EMERALD)

# Wings: carbon elements, pearl end plates with an emerald edge.
bare(np.where(FRONT_WING, 1.0, 0))
plate = (X > 1.7) & (SIDE > 0.93) & (N[..., 1] * np.sign(Y) > 0.2)
paint(np.where(plate, 1.0, 0), PEARL)
paint(np.where(plate, below(Z, 0.262), 0), EMERALD)
bare(np.where(REAR_WING, 1.0, 0))
flap = REAR_WING & (Z > 0.958) & (X < -2.645) & (SIDE < 0.640) & (Z > 0.958 + (-2.662 - X) * 0.35)
paint(np.where(flap, 1.0, 0), PEARL)
ends = REAR_WING & (SIDE > 0.6405) & (Z > 0.80)
paint(np.where(ends, 1.0, 0), PEARL)
paint(np.where(ends, below(Z, 0.822), 0), EMERALD)

# Lettering. On each flank it reads from outside the car.
for s in (1, -1):
    out = BODY & (Y * s > 0) & (N[..., 1] * s > 0.2)
    u = -s * X
    art, k = text("PATEL", 0.092, spacing=0.05)
    stamp(art, k, u - s * 0.62, Z - 0.566, out & (SIDE > 0.40), INK)
    art, k = text("28", 0.150, slant=0.16, spacing=-0.02)
    stamp(art, k, u - s * 1.10, Z - 0.905, out & (X < -0.75), INK)
    # A small Indian flag beside the cockpit, saffron uppermost.
    fu, fv = u - s * 0.36, Z - 0.790
    flag = out & (np.abs(fu) < 0.042) & (np.abs(fv) < 0.028) & (SIDE > 0.2) & (SIDE < 0.36)
    for low, high, tint in ((0.0093, 0.03, (255, 143, 44)), (-0.0093, 0.0093, (250, 250, 248)), (-0.03, -0.0093, (18, 125, 40))):
        paint(np.where(flag & (fv >= low) & (fv < high), 1.0, 0), np.array(tint, float))
    r = np.hypot(fu, fv)
    paint(np.where(flag & (r < 0.0078) & ((r > 0.0052) | (r < 0.002)), 1.0, 0), np.array([20, 35, 120.0]))
    # PP on the fin.
    art, k = text("PP", 0.040, spacing=-0.02, slant=0.16)
    stamp(art, k, u - s * 1.86, Z - 0.880, out & (X < -1.6) & (SIDE < 0.02), EMERALD)
# The number again on the nose, for whoever is ahead.
art, k = text("28", 0.150, spacing=-0.02)
stamp(art, k, Y * 1.32, -(X - 1.92) * 0.52, BODY & (N[..., 2] > 0.3) & (X > 1.7), INK)
# And the name across the flap, which faces forwards.
art, k = text("PATEL", 0.075, spacing=0.12)
stamp(art, k, Y, -(X + 2.755), flap & (N[..., 2] > 0.3), INK)

ao = np.asarray(Image.fromarray(bakes["ao"]).resize((SIZE, SIZE), Image.BICUBIC)).clip(0, 1)
HALF = (SIZE // 2, SIZE // 2)
flip = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)[::-1])
colour_path, data_path = os.path.join(WORK, "colour.png"), os.path.join(WORK, "surface.png")
flip(colour).resize(HALF, Image.LANCZOS).save(colour_path)
# Red: ambient occlusion. Green: roughness. Blue: how much carbon shows; the viewer weaves it.
rough = 0.34 * (1 - weave) + 0.42 * weave
flip(np.dstack([ao, rough, weave]) * 255).resize((SIZE // 4, SIZE // 4), Image.LANCZOS).save(data_path)

shade = 1 - bakes["ground"]
shade = np.clip(shade - 0.015, 0, 1) ** 1.05
def fade(n, start, over):  # to nothing before the picture's edge, so it is never cut off
    t = ((np.minimum(np.arange(n), np.arange(n)[::-1]) - start) / over).clip(0, 1)
    return t * t * (3 - 2 * t)


edge = np.outer(fade(384, 8, 70), fade(768, 38, 95))
shade = Image.fromarray((shade * edge * 255).clip(0, 255).astype(np.uint8)[::-1]).filter(ImageFilter.GaussianBlur(1.6))
Image.merge("LA", (Image.new("L", shade.size, 0), shade)).convert("RGBA").save(os.path.join(WORK, "shadow.png"))

# ---------------------------------------------------------------- export
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, "car.blend"))
for obj in bpy.context.scene.objects:
    material = bpy.data.materials.new(obj.name)
    material.use_nodes = True
    obj.data.materials.clear()
    obj.data.materials.append(material)
    if obj.name == "paint":
        tree = material.node_tree
        shader = tree.nodes["Principled BSDF"]
        for path, target, space in ((colour_path, "Base Color", "sRGB"), (data_path, None, "Non-Color")):
            node = tree.nodes.new("ShaderNodeTexImage")
            node.image = bpy.data.images.load(path)
            node.image.colorspace_settings.name = space
            if target:
                tree.links.new(node.outputs["Color"], shader.inputs[target])
            else:
                parts = tree.nodes.new("ShaderNodeSeparateColor")
                tree.links.new(node.outputs["Color"], parts.inputs["Color"])
                tree.links.new(parts.outputs["Green"], shader.inputs["Roughness"])
                tree.links.new(parts.outputs["Blue"], shader.inputs["Metallic"])
bpy.ops.export_scene.gltf(filepath=os.path.join(WORK, "raw.glb"), export_format="GLB", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_image_format="AUTO", export_yup=True)
