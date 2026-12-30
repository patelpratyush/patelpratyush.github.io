// The F1 car in its studio. Loaded only when the car is about to be seen.
import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, Color, DirectionalLight, DoubleSide, Group, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { CENTRE, distance, FOV, OVERHANG, TILT } from "./car";

const EMERALD = 0x0a684c;

// Softboxes round the car: [width, height, x, y, z, brightness]. Only ever seen as reflections.
const SOFTBOXES = [
  [9, 3.2, 0, 6.5, 0.5, 7.5], // overhead bank
  [3.4, 4.2, -7, 3.6, 5, 8], // key, front left
  [3, 3, 7.5, 2.6, 5, 2.6], // fill, front right
  [12, 0.7, 0, 4.2, -7, 13], // rim strip behind
  [0.8, 4.5, 8, 2.4, -4, 11], // rim, back right
  [0.8, 4.5, -8.5, 2.4, -3.5, 9], // rim, back left
  [12, 0.35, 0, 0.9, 8.5, 2.2], // a low line along the near flank
];

function studio(renderer) {
  const scene = new Scene();
  const geometry = new BoxGeometry(1, 1, 1);
  const add = (size, at, light) => {
    const box = new Mesh(geometry, new MeshBasicMaterial({ color: new Color(light, light, light), side: DoubleSide }));
    box.scale.set(...size);
    box.position.set(...at);
    box.lookAt(0, 0.5, 0);
    scene.add(box);
  };
  const room = new Mesh(geometry, new MeshBasicMaterial({ color: new Color(0.42, 0.45, 0.44), side: BackSide }));
  room.scale.set(30, 18, 30);
  room.position.y = 8.9;
  scene.add(room);
  for (const [w, h, x, y, z, light] of SOFTBOXES) add([w, h, 0.05], [x, y, z], light);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.012);
  pmrem.dispose();
  scene.traverse((o) => o.material?.dispose());
  geometry.dispose();
  return target;
}

// Shows a 2x2 twill where a surface is carbon. It is woven from the surface's position, so
// it needs no texture, and it fades out before the threads get finer than the pixels.
function weave(material, local, amount) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.carLocal = { value: local };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 carLocal;\nvarying vec3 vCarAt;\nvarying vec3 vCarNormal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCarAt = (carLocal * vec4(position, 1.0)).xyz;\nvCarNormal = objectNormal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vCarAt;
        varying vec3 vCarNormal;
        uniform mat3 normalMatrix;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 facing = abs(vCarNormal);
          vec3 across = vec3(1.0, 0.0, 0.0);
          vec3 along = vec3(0.0, 0.0, 1.0);
          if (facing.z > facing.y && facing.z > facing.x) along = vec3(0.0, 1.0, 0.0);
          else if (facing.x > facing.y) across = vec3(0.0, 1.0, 0.0);
          vec2 tow = vec2(dot(vCarAt, across), dot(vCarAt, along)) / 0.0125;
          vec3 pitch = max(fwidth(vCarAt.xyz), vec3(1e-6)) / 0.0125;
          float seen = (${amount}) * (1.0 - smoothstep(0.35, 0.95, length(pitch)));
          vec2 cell = floor(tow);
          vec2 within = fract(tow) - 0.5;
          float over = step(mod(cell.x + cell.y, 4.0), 1.5);
          diffuseColor.rgb *= mix(1.0, mix(0.62, 1.75, over), seen);
          vec3 lean = over > 0.5 ? across * within.x : along * within.y;
          normal = normalize(normal + (normalMatrix * lean) * 0.5 * seen);
        }`);
  };
  return material;
}

// Every surface but the paint has its occlusion baked into its vertices.
const MATERIALS = {
  carbon: (local) => weave(new MeshPhysicalMaterial({ color: 0x26292a, roughness: 0.5, clearcoat: 0.32, clearcoatRoughness: 0.22, side: DoubleSide }), local, "1.0"),
  arms: () => new MeshPhysicalMaterial({ color: 0x34383a, metalness: 0.55, roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.2 }),
  rubber: () => new MeshStandardMaterial({ color: 0x1b1c1d, roughness: 0.83 }),
  accent: () => new MeshStandardMaterial({ color: 0x11805d, roughness: 0.5, side: DoubleSide }),
  metal: () => new MeshStandardMaterial({ color: 0xb4b9bb, metalness: 1, roughness: 0.27, side: DoubleSide }),
  satin: () => new MeshStandardMaterial({ color: 0x4c5153, metalness: 0.9, roughness: 0.42, side: DoubleSide }),
  lamp: () => new MeshStandardMaterial({ color: 0x5a0508, emissive: 0xff1a1a, emissiveIntensity: 0.9, roughness: 0.3 }),
  exhaust: () => new MeshStandardMaterial({ color: 0x8d8078, metalness: 1, roughness: 0.4, side: DoubleSide }),
  upholstery: () => new MeshStandardMaterial({ color: 0x1d2021, roughness: 0.92, side: DoubleSide }),
  screen: () => new MeshStandardMaterial({ color: 0x050807, emissive: EMERALD, emissiveIntensity: 0.6, roughness: 0.15 }),
  mirror: () => new MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, side: DoubleSide }),
};

function dress(mesh, sharpness) {
  mesh.updateWorldMatrix(true, false);
  const old = mesh.material;
  if (mesh.name === "paint") {
    const surface = old.roughnessMap;
    old.map.anisotropy = surface.anisotropy = sharpness;
    mesh.material = weave(
      new MeshPhysicalMaterial({
        map: old.map, roughnessMap: surface, aoMap: surface, roughness: 1, metalness: 0, clearcoat: 1,
        clearcoatRoughness: 0.045, iridescence: 0.12, iridescenceIOR: 1.6, side: DoubleSide,
      }),
      mesh.matrixWorld,
      "texture2D(roughnessMap, vRoughnessMapUv).b"
    );
  } else {
    mesh.material = MATERIALS[mesh.name](mesh.matrixWorld);
    mesh.material.vertexColors = Boolean(mesh.geometry.attributes.color);
  }
  old.dispose();
  mesh.castShadow = mesh.receiveShadow = true;
}

export async function createCarScene(canvas, { signal }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 60);
  const environment = studio(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.62;

  const key = new DirectionalLight(0xfffaf2, 1.35);
  key.position.set(-3.5, 7, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 2, far: 15 });
  key.shadow.normalBias = 0.018;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  const rim = new DirectionalLight(0xe8f4ff, 1.5);
  rim.position.set(4, 3.5, -6);
  scene.add(key, rim);

  const car = new Group();
  scene.add(car);

  const free = () => {
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const map of [o.material?.map, o.material?.roughnessMap]) map?.dispose();
      o.material?.dispose();
    });
    key.shadow.map?.dispose();
    environment.dispose();
    renderer.dispose();
  };

  let model, shadow;
  try {
    [model, shadow] = await Promise.all([
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/car/car.glb"),
      new TextureLoader().loadAsync("/car/shadow.webp"),
    ]);
  } catch (error) {
    free();
    throw error;
  }
  const sharpness = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const meshes = [];
  model.scene.traverse((o) => o.isMesh && meshes.push(o));
  model.scene.updateMatrixWorld(true);
  for (const mesh of meshes) dress(mesh, sharpness);
  // The shadow the studio's ceiling throws under the car, baked with the model.
  const ground = new Mesh(new PlaneGeometry(7.4, 3.8), new MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false, toneMapped: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.002;
  ground.renderOrder = -1;
  car.add(model.scene, ground);
  for (const o of car.children) o.position.sub({ x: CENTRE[0], y: CENTRE[1], z: CENTRE[2] });

  if (signal.aborted) {
    free();
    signal.throwIfAborted();
  }

  let aspect = 1;
  return {
    resize(width, height) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      camera.aspect = aspect = width / height;
      camera.updateProjectionMatrix();
    },
    shade(strength) {
      ground.material.opacity = strength;
    },
    compile: () => renderer.compileAsync(scene, camera),
    draw(yaw, tilt = TILT) {
      car.rotation.y = yaw;
      const d = distance(yaw, aspect / OVERHANG, tilt);
      camera.position.set(0, d * Math.sin(tilt), d * Math.cos(tilt));
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
    dispose: free,
  };
}
