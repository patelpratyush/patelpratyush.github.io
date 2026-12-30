# The F1 car

`car.glb` is adapted from **"F1 2022 concept car"** by **The_3D_Dude**, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- Original: https://sketchfab.com/3d-models/f1-2022-concept-car-47bd9f66d55141958e09b7c75edfdab4
- Author: https://sketchfab.com/The_3D_Dude
- Downloaded from the Objaverse mirror of Sketchfab:
  https://huggingface.co/datasets/allenai/objaverse (`glbs/000-159/47bd9f66d55141958e09b7c75edfdab4.glb`)

**Kept, simplified:** the bodywork and halo, front wing, floor, rear wing end plates and swan
necks, suspension arms, onboard camera, brake duct winglets.

**New:** tyres, wheels, covers and brake drums, rear wing elements and DRS, cockpit, seat, belts and
steering wheel, mirrors, shark fin, exhaust, crash structure and rain light, floor edges and
fences, the livery, all materials, the baked shading and the shadow.

The livery's lettering is set in [Archivo](https://github.com/google/fonts/tree/main/ofl/archivo)
(SIL Open Font License 1.1). The studio reflections are made in code; no HDRI is used. The car
isn't connected with Formula 1, the FIA or any team.

## Rebuilding

```bash
pip install bpy pillow                                   # Blender as a Python module
python scripts/car/model.py SOURCE.glb WORKDIR           # geometry and baking, about a minute
python scripts/car/livery.py WORKDIR Archivo.ttf         # paint and export
node scripts/car/optimise.mjs WORKDIR                    # car.glb and shadow.webp
node scripts/car/still.cjs http://localhost:3000         # still.webp, from the running site
node scripts/car/small.cjs                               # small.webp, the one beside the strands
```
