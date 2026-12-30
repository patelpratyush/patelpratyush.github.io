// Compresses the exported model: node scripts/car/optimise.mjs WORKDIR
import { statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

const work = process.argv[2];
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});
const doc = await io.read(`${work}/raw.glb`);
await doc.transform(
  dedup(),
  weld(),
  prune({ keepAttributes: true }), // the viewer reads the baked occlusion in COLOR_0
  textureCompress({ encoder: sharp, targetFormat: "webp", slots: /baseColor/, quality: 92 }),
  textureCompress({ encoder: sharp, targetFormat: "webp", slots: /metallicRoughness/, quality: 86 }),
  meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13 })
);
await io.write("public/car/car.glb", doc);
await sharp(`${work}/shadow.png`).webp({ quality: 80, alphaQuality: 90 }).toFile("public/car/shadow.webp");
for (const file of ["car.glb", "shadow.webp"]) console.log(file, statSync(`public/car/${file}`).size);
