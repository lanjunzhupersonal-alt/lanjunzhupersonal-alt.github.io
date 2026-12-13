import { GLTFLoader } from '../bellows-lab/three/GLTFLoader.js';
import { RoomEnvironment } from '../bellows-lab/three/RoomEnvironment.js';
import { district } from './district.js?v=mile4';
import * as T from '../bellows-lab/three/three.module.min.js';
import { metresPerUnit as unit } from './route.js?v=mile4';

const world = ({ x, y }, h = 0) => new T.Vector3(-y * unit, h, -x * unit);
const box = new T.BoxGeometry();
const materials = new Map();
function finish(color, shine = false) {
  const key = color + ':' + shine;
  if (!materials.has(key))
    materials.set(
      key,
      shine
        ? new T.MeshPhongMaterial({ color, specular: 0x455365, shininess: 41, side: T.DoubleSide })
        : new T.MeshLambertMaterial({ color, side: T.DoubleSide }),
    );
  return materials.get(key);
}
function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function block(parent, color, x, y, z, w, h, l) {
  const mesh = part(parent, box, finish(color), x, y, z);
  mesh.scale.set(w, h, l);
  return mesh;
}
function shadowMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d'),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#15263ce0');
  g.addColorStop(0.5, '#192a427a');
  g.addColorStop(1, '#1b253300');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
const shade = shadowMap();
function shadow(parent, w, l) {
  const mesh = part(
    parent,
    new T.PlaneGeometry(w, l),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    0,
    0.034,
    0,
  );
  mesh.rotation.x = -Math.PI / 2;
}
// Rounded superellipse cross sections give the roof, shoulder and sill independent profiles.
function shell(parent, material, sections) {
  const vertices = [],
    indices = [],
    sides = 40;
  sections.forEach(([y, w, front, rear, n = 4], i) => {
    const pow = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n);
    for (let j = 0; j < sides; j++) {
      const angle = (j * 2 * Math.PI) / sides;
      vertices.push(
        w * pow(Math.cos(angle)),
        y,
        (rear + front) / 2 + ((rear - front) * pow(Math.sin(angle))) / 2,
      );
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      if (i) indices.push(a, b, b - sides, a, b - sides, a - sides);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return part(parent, geo, material);
}
// Low-detail traffic and a temporary silhouette while the main car loads.
function vehicle(primary) {
  const group = new T.Group();
  const paint = finish(primary ? 0xe6aa24 : 0xb7c3ce, true);
  const dark = finish(primary ? 0x0c131e : 0x677786, true);
  const glass = finish(primary ? 0x263747 : 0x8390a1, true);
  const plastic = primary ? 0x202936 : 0x596777;
  const lamp = new T.MeshBasicMaterial({ color: primary ? 0xff2439 : 0xb8686a });
  const led = new T.MeshBasicMaterial({ color: primary ? 0xff9873 : 0xcd7e7c });
  function strip(material, x, y, z, w, h, d, yaw = 0, slope = 0) {
    const mesh = part(group, box, material, x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.set(0, yaw, slope, 'YXZ');
    return mesh;
  }
  shadow(group, 3.48, 6.85);
  shadow(group, 2.88, 6.38);
  shell(group, finish(plastic), [
    [0.13, 0.72, -1.89, 1.89, 6],
    [0.18, 0.83, -2.03, 2.04, 6],
    [0.32, 0.875, -2.105, 2.108, 6],
    [0.38, 0.88, -2.11, 2.09, 6],
  ]);
  shell(group, paint, [
    [0.292, 0.866, -2.073, 2.09, 6],
    [0.38, 0.884, -2.119, 2.13, 6],
    [0.52, 0.891, -2.132, 2.127, 6],
    [0.6, 0.888, -2.119, 2.09, 6],
    [0.655, 0.892, -2.105, 2.064, 6],
    [0.796, 0.907, -2.066, 2.072, 6],
    [0.887, 0.9, -1.87, 2.068, 6],
    [0.941, 0.884, -1.58, 2.03, 6],
    [0.979, 0.86, -1.351, 1.993, 5],
    [0.992, 0.01, -0.2, 0.2],
  ]);
  // A short bonnet, steep hatch and long, nearly level roof.
  shell(group, glass, [
    [0.927, 0.869, -1.623, 2.022, 6],
    [1.041, 0.842, -1.385, 1.96, 5],
    [1.394, 0.753, -0.75, 1.657, 5],
    [1.48, 0.728, -0.525, 1.571, 5],
    [1.509, 0.676, -0.38, 1.39, 5],
    [1.517, 0.01, 0, 0.1],
  ]);
  shell(group, dark, [
    [1.441, 0.751, -0.593, 1.632, 5],
    [1.489, 0.733, -0.509, 1.638, 5],
    [1.541, 0.658, -0.329, 1.407, 5],
    [1.563, 0.35, -0.14, 1.17, 5],
    [1.566, 0.01, 0.5, 0.51],
  ]);
  // Piano black tailgate with a curved rear face. Keep the rear lamps separate.
  const profile = (x, y) => 2.088 - 0.075 * (y - 0.66) - 0.087 * (x / 0.86) ** 4;
  const panel = new T.BufferGeometry(),
    points = [],
    indices = [];
  for (let i = 0; i <= 36; i++) {
    const x = (i / 18 - 1) * 0.817;
    for (const h of [0.652, 1.007]) points.push(x, h, profile(x, h));
    const k = i * 2;
    if (i) indices.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
  }
  panel.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  panel.setIndex(indices);
  panel.computeVertexNormals();
  part(group, panel, dark);
  for (const side of [-1, 1]) {
    strip(dark, side * 0.585, 0.873, 2.047, 0.468, 0.161, 0.061, side * 0.15, side * 0.05);
    strip(lamp, side * 0.574, 0.915, 2.088, 0.47, 0.047, 0.021, side * 0.15, side * 0.077);
    strip(lamp, side * 0.793, 0.883, 2.052, 0.044, 0.11, 0.024, side * 0.15, side * 0.18);
    strip(lamp, side * 0.686, 0.836, 2.073, 0.228, 0.027, 0.02, side * 0.15, side * 0.025);
    strip(lamp, side * 0.807, 0.883, 1.946, 0.029, 0.052, 0.217, side * -0.125);
    strip(led, side * 0.606, 0.928, 2.096, 0.36, 0.01, 0.022, side * 0.15, side * 0.077);
    strip(dark, side * 0.603, 0.775, -2.05, 0.437, 0.105, 0.073, -side * 0.22, side * 0.12);
    strip(
      finish(0xf4fcff),
      side * 0.59,
      0.798,
      -2.09,
      0.427,
      0.032,
      0.03,
      -side * 0.22,
      side * 0.12,
    );
    strip(dark, side * 0.924, 1.018, -0.883, 0.214, 0.093, 0.148);
    strip(paint, side * 0.946, 1.057, -0.885, 0.162, 0.045, 0.142);
    strip(dark, side * 0.804, 1.224, 0.053, 0.045, 0.55, 0.096, 0, side * 0.239);
    strip(paint, side * 0.761, 1.204, 1.29, 0.088, 0.49, 0.192, 0, side * 0.239);
    strip(finish(0xb1becd), side * 0.722, 1.48, 0.51, 0.047, 0.027, 1.46);
    strip(finish(plastic), side * 0.89, 0.315, 0, 0.035, 0.104, 2.27);
    strip(finish(0xb7c4d6), side * 0.908, 0.83, 0.811, 0.016, 0.034, 0.14);
    strip(finish(0xb7c4d6), side * 0.908, 0.83, -0.11, 0.016, 0.034, 0.14);
    strip(finish(0xab2034), side * 0.69, 0.387, 2.09, 0.191, 0.036, 0.027, side * 0.225);
    for (const z of [-1.385, 1.385]) {
      function wheel(radius, thickness, x, mat, n = 32) {
        const m = part(
          group,
          new T.CylinderGeometry(radius, radius, thickness, n),
          mat,
          side * x,
          0.343,
          z,
        );
        m.rotation.z = Math.PI / 2;
      }
      wheel(0.343, 0.212, 0.793, finish(plastic));
      wheel(0.249, 0.016, 0.903, finish(0xadb9c8, true));
      wheel(0.217, 0.014, 0.913, dark);
      if (primary)
        for (let j = 0; j < 5; j++) {
          const spoke = strip(finish(0xced7e2, true), side * 0.922, 0.343, z, 0.014, 0.44, 0.047);
          spoke.rotation.x = (Math.PI * j) / 5;
        }
      wheel(0.069, 0.015, 0.93, finish(0x9da9b6));
    }
  }
  strip(dark, 0, 1.463, 1.607, 1.32, 0.049, 0.147);
  strip(lamp, 0, 1.454, 1.685, 0.515, 0.024, 0.015);
  strip(dark, 0.077, 1.046, 1.97, 0.558, 0.022, 0.035, 0, -0.036);
  strip(finish(0xbbc6ce), 0, 0.472, 2.134, 0.556, 0.146, 0.012);
  strip(finish(0x2c3746), 0, 0.475, 2.142, 0.497, 0.116, 0.01);
  return group;
}
function populate(scene) {
  const batches = new Map(),
    matrix = new T.Matrix4(),
    sphere = new T.IcosahedronGeometry(1, 1);
  const q = new T.Quaternion(),
    pos = new T.Vector3(),
    scale = new T.Vector3(),
    angle = new T.Euler();
  function add(color, x, y, z, w, h, d, geo = box, yaw = 0, pitch = 0, roll = 0) {
    // Cull buildings by block instead of drawing the entire district at street level.
    const key = geo.uuid + ':' + Math.floor(z / 105) + ':' + Math.floor(x / 126);
    if (!batches.has(key)) batches.set(key, { geo, items: [] });
    matrix.compose(
      pos.set(x, y, z),
      q.setFromEuler(angle.set(pitch, yaw, roll)),
      scale.set(w, h, d),
    );
    batches.get(key).items.push([matrix.clone(), new T.Color(color)]);
  }
  district(add);
  const span = 156 * unit,
    length = 90 * unit;
  // Avenue and cross streets, clipped sidewalks and blocks. One draw call per finish.
  add(0xe4e9ee, 0, -0.85, -160, 2900, 0.5, 2900);
  add(0xa7b5c4, -308, -0.25, -160, 965, 0.5, 1610);
  for (let i = -4; i <= 9; i++) {
    const z = -i * length;
    for (const x of [0, -span]) {
      for (const sign of [-1, 1]) {
        add(0xf9fcff, x + sign * 5.5, 0.006, z - length / 2, 0.16, 0.01, length - 12);
        for (let j = 0; j < 8; j++)
          add(0xffffff, x + sign * 1.85, 0.005, z - 10 - j * 5.9, 0.153, 0.01, 2.95);
        for (let j = -5; j <= 5; j++)
          add(0xe9eef5, x + j * 0.92, 0.006, z + sign * 6.8, 0.47, 0.01, 2.45);
      }
    }
    for (let j = 0; j < 16; j++) add(0xffffff, -9 - j * 5.85, 0.005, z, 3, 0.01, 0.15);
    for (const x of [-span / 2, -1.5 * span, -2.5 * span]) {
      add(0xdce1e7, x, 0.075, z - length / 2, span - 11.55, 0.15, length - 10);
      add(0xeef1f6, x, 0.16, z - length / 2, span - 12, 0.05, length - 10.5);
    }
    add(0xeff2f5, 8.1, 0.09, z - length / 2, 4.6, 0.18, length);
    for (const x of [8.4, -8.4, -span + 8.4, -span - 8.4]) {
      for (let j = 0; j < 5; j++) {
        if (
          ((x === -8.4 && (i === 0 || i === 2)) || (x === 8.4 && (i === 4 || i === 5))) &&
          j > 0 &&
          j < 4
        )
          continue;
        const p = z - 10 - j * 10.25,
          h = 3.6 + Math.sin(i * 9 + j * 33) * 0.54;
        add(0xb0bbc3, x, h * 0.43, p, 0.18, h * 0.86, 0.18);
        add(0xaec9bb, x, h, p, 1.48, h * 0.45, 1.46, sphere);
        add(0xc4d8c9, x - 0.46, h + 0.8, p - 0.14, 1.14, h * 0.39, 1.16, sphere);
        add(0xc5d2d1, x + 0.55, 0.2, p + 0.57, 1.55, 0.014, 1.8, sphere);
      }
    }
    for (let j = 0; j < 10; j++) {
      for (const sign of [-1, 1]) {
        const x = -11 - j * 9.3;
        add(0xb0bbc3, x, 1.8, z + sign * 7.3, 0.16, 3.6, 0.16);
        add(0xb9d0c1, x, 3.7, z + sign * 7.3, 1.22, 1.68, 1.31, sphere);
      }
    }
    for (const x of [0, -span]) {
      const side = x === 0 ? 1 : -1;
      add(0x737f8e, x + side * 6.3, 3.1, z, 0.105, 6.2, 0.105);
      add(0x737f8e, x + side * 3, 6.15, z, 6.65, 0.105, 0.105);
      for (const dx of [0, 3.65]) {
        add(0x364253, x + dx * side, 5.56, z, 0.49, 1.2, 0.27);
        add(0x15edac, x + dx * side, 5.23, z, 0.159, 0.159, 0.183, sphere);
      }
    }
  }
  const matte = new T.MeshLambertMaterial();
  for (const { geo, items } of batches.values()) {
    const mesh = new T.InstancedMesh(geo, matte, items.length);
    items.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.receiveShadow = mesh.castShadow = true;
    scene.add(mesh);
  }
}
export function createStreet(canvas, atlas, redraw) {
  const surface = document.createElement('canvas');
  const context = surface.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas: surface, context, antialias: true });
  const dpr = window.devicePixelRatio > 1 ? 1.75 : 1.5;
  const H = Math.round(386 * dpr);
  renderer.setSize(Math.round(932 * dpr), H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const aerial = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1400);
  const map = atlas.getContext('2d');
  const driverWidth = Math.round(600 * dpr);
  const fog = new T.FogExp2(0xf5f8fc, 0.024);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 600 / 386, 0.15, 115);
  renderer.setClearColor(0xf5f8fc);

  scene.add(new T.HemisphereLight(0xfffdf9, 0xb8c5db, 2.15));
  const sun = new T.DirectionalLight(0xfffbf2, 1.69);
  sun.position.set(178, 410, 26);
  sun.target.position.set(-12, 0, -151);
  scene.add(sun.target);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    near: 60,
    far: 860,
    left: -281,
    right: 281,
    top: 281,
    bottom: -281,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.24;
  sun.shadow.bias = -0.00032;
  scene.add(sun);
  populate(scene);
  const ego = new T.Group();
  const preview = vehicle(true),
    other = vehicle(false);
  ego.add(preview);
  const wheels = [];
  const axle = new T.Vector3(1, 0, 0),
    spin = new T.Quaternion();
  // One instance for the two cameras. Local -Z is forward, Y=0 is road level.
  new GLTFLoader()
    .loadAsync(new URL('id4.glb', import.meta.url).href)
    .then(({ scene: model }) => {
      const room = new RoomEnvironment();
      const pmrem = new T.PMREMGenerator(renderer);
      const reflection = pmrem.fromScene(room, 0.045).texture;
      room.dispose();
      pmrem.dispose();
      model.traverse((node) => {
        node.layers.set(1);
        if (node.isMesh) {
          node.material.envMap = reflection;
          node.material.envMapIntensity = node.material.name === 'glass' ? 0.35 : 0.55;
        }
      });
      for (const wheel of model.children.slice(1)) {
        wheels.push({ wheel, rest: wheel.quaternion.clone() });
      }
      ego.remove(preview);
      ego.add(model);
      shadow(ego, 3.67, 7.15);
      shadow(ego, 2.92, 6.64);
      ego.traverse((o) => o.layers.set(1));
      redraw();
    })
    .catch((error) => console.warn('ID.4 model unavailable', error));
  scene.add(ego);
  // Separate depth pass on the map keeps the vehicle readable behind a tall facade.
  ego.traverse((child) => child.layers.set(1));
  camera.layers.enable(1);
  scene.children.filter((o) => o.isLight).forEach((o) => o.layers.enable(1));
  const traffic = [
    [-3.72, 9, 1.05],
    [3.72, 14, 0.83],
    [0, 30, 1.03],
    [-3.72, 32, 1.02],
    [3.72, 46, 0.89],
  ].map(([lane, lead, rate]) => {
    const car = other.clone();
    car.scale.set(1, lane > 0 ? 1.12 : 0.94, 1);
    scene.add(car);
    return { car, lane, lead, rate };
  });
  const geometry = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(300 * 6), 3);
  geometry.setAttribute('position', vertices);
  const indices = [];
  for (let i = 0; i < 598; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  geometry.setIndex(indices);
  const path = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ color: 0x087cff, side: T.DoubleSide }),
  );
  path.frustumCulled = false;
  scene.add(path);
  const obscured = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0x388cf8,
      side: T.DoubleSide,
      depthFunc: T.GreaterDepth,
      transparent: true,
      opacity: 0.37,
      depthWrite: false,
    }),
  );
  obscured.frustumCulled = false;
  obscured.layers.set(2);
  scene.add(obscured);
  // A pair of chevrons follows the lane, including on curved approaches.
  const cues = [7, 9.1].map((distance) => {
    const node = new T.Group();
    for (const side of [-1, 1]) {
      const arm = part(node, box, new T.MeshBasicMaterial({ color: 0xe1f5ff }), side * 0.27, 0, 0);
      arm.scale.set(0.74, 0.01, 0.23);
      arm.rotation.y = -side * 0.62;
    }
    scene.add(node);
    return { node, distance };
  });
  const out = canvas.getContext('2d');
  const marker = new T.Group();
  const badge = document.createElement('canvas');
  badge.width = badge.height = 128;
  const ink = badge.getContext('2d');
  ink.beginPath();
  ink.arc(64, 57, 53, 0, 2 * Math.PI);
  ink.fillStyle = '#ff4054';
  ink.fill();
  ink.strokeStyle = '#fff';
  ink.lineWidth = 7;
  ink.stroke();
  ink.fillStyle = '#fff';
  ink.fillRect(42, 33, 6, 53);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      if ((i + j) % 2 === 0) ink.fillRect(48 + i * 10, 34 + j * 10, 10, 10);
  const texture = new T.CanvasTexture(badge);
  texture.colorSpace = T.SRGBColorSpace;
  const flag = new T.Sprite(new T.SpriteMaterial({ map: texture }));
  flag.scale.setScalar(1.26);
  flag.position.y = 2.48;
  marker.add(flag);
  part(
    marker,
    new T.CylinderGeometry(0.043, 0.043, 2.1),
    new T.MeshBasicMaterial({ color: 0xff4054 }),
    0,
    1.05,
    0,
  );
  scene.add(marker);
  const scratch = new T.Vector3();
  // One chassis, one road and one position. The high camera is offset just enough
  // to show the Fifth Avenue facades, while keeping the nose pointing up the road.
  return (drive, perspective, focus, width, full) => {
    const { pose, steps, stop, odometer } = drive;
    const start = world(pose);
    ego.position.copy(start);
    ego.scale.setScalar(1);
    ego.rotation.y = pose.heading;
    spin.setFromAxisAngle(axle, (-odometer * unit) / 0.378);
    for (const { wheel, rest } of wheels) wheel.quaternion.multiplyQuaternions(spin, rest);
    const rear = new T.Vector3(0, 0, 1).applyQuaternion(ego.quaternion);
    camera.position.copy(start).addScaledVector(rear, 8.96);
    camera.position.x += 1.15 * rear.z;
    camera.position.z -= 1.15 * rear.x;
    camera.position.y = 4.43;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(-0.272, pose.heading + 0.11, 0);
    camera.setViewOffset(1200, 772, -64, 0, 1200, 772);
    for (const { car, lane, lead, rate } of traffic) {
      // Keep other cars travelling down Fifth even as the camera turns away.
      const spacing = lead + (rate - 1) * odometer * unit;
      const roadZ = (40 - odometer) * unit - spacing;
      const loop = 540 * unit;
      car.position.set(lane, 0, roadZ + Math.round((start.z - roadZ) / loop) * loop);
      car.visible =
        (lane !== 0 || Math.abs(start.z - car.position.z) > 9) &&
        (lane >= 0 || pose.y === 0 || Math.abs(start.z - car.position.z) > 7);
    }
    // The blue ribbon is the same sampled centre line used by both maps.
    let n = 0;
    const ribbon = ({ x, y, heading }) => {
      const a = -y * unit,
        b = -x * unit,
        dx = Math.cos(heading) * 0.88,
        dz = -Math.sin(heading) * 0.88;
      vertices.setXYZ(n++, a - dx, 0.021, b - dz);
      vertices.setXYZ(n++, a + dx, 0.021, b + dz);
    };
    for (const { node, distance } of cues) {
      node.visible = !stop || drive.remaining * unit > distance;
      if (!node.visible) continue;
      let previous = pose,
        remaining = distance / unit;
      if (!stop) {
        node.position.copy(start).addScaledVector(rear, -distance);
        node.rotation.y = pose.heading;
      } else
        for (const step of steps) {
          if (step.length >= remaining) {
            node.position.copy(world(previous)).lerp(world(step.to), remaining / step.length);
            node.rotation.y = step.to.heading;
            break;
          }
          remaining -= step.length;
          previous = step.to;
        }
      node.position.y = 0.041;
      node.scale.setScalar(1);
    }
    ribbon(pose);
    if (stop) steps.forEach((s) => ribbon(s.to));
    else ribbon({ ...pose, x: pose.x + 820 });
    vertices.needsUpdate = true;
    geometry.setDrawRange(0, (n - 2) * 3);
    marker.visible = !!stop;
    if (stop) marker.position.copy(world({ x: stop.x, y: Math.sign(stop.side) * 5.96 }));
    if (perspective) {
      renderer.setViewport(0, 0, driverWidth, H);
      scene.fog = fog;
      renderer.render(scene, camera);
      out.drawImage(surface, 0, 0, driverWidth, H, 0, 0, 674, 386);
    }
    scene.fog = null;
    const panelWidth = width === 932 && !full ? 632 : width;
    // As the museums change sides, a gentle orbit reveals their street-facing entrances.
    const west = T.MathUtils.smoothstep(pose.x, 275, 373);
    const yaw = pose.heading + 0.49 - west * 1.07,
      pitch = 0.68;
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw),
      tilt = Math.sin(pitch);
    const dx = (focus.x - pose.x) * unit,
      dy = (focus.y - pose.y) * unit;
    const forward = (cos * dx + sin * dy) * tilt + focus.height * Math.cos(pitch);
    const right = sin * dx - cos * dy;
    // Fit the vehicle and the place being previewed, even when browsing behind it.
    const zoom = Math.min(
      3.78 - west * 0.98,
      (panelWidth - 237) / Math.max(1, Math.abs(right)),
      198 / Math.max(1, Math.abs(forward)),
    );
    const clamp = (n, l, h) => Math.min(h, Math.max(l, n));
    const ox = clamp(
      panelWidth * (0.46 - west * 0.095),
      Math.max(93, 104 - right * zoom),
      Math.min(panelWidth - 88, panelWidth - 95 - right * zoom),
    );
    const oy = clamp(248, Math.max(94, 79 + forward * zoom), Math.min(284, 269 + forward * zoom));
    aerial.position.set(
      start.x + sin * 700 * Math.cos(pitch),
      700 * tilt,
      start.z + cos * 700 * Math.cos(pitch),
    );
    aerial.rotation.set(-pitch, yaw, 0, 'YXZ');
    Object.assign(aerial, {
      left: -ox / zoom,
      right: (width - ox) / zoom,
      bottom: (oy - 386) / zoom,
      top: oy / zoom,
    });
    aerial.updateProjectionMatrix();
    const W = Math.round(width * dpr);
    if (atlas.width !== W) {
      atlas.width = W;
      atlas.height = H;
    }
    renderer.setViewport(0, 0, W, H);
    // Car and direction arrows are intentionally enlarged as map symbols.
    const scale = Math.min(9, 14.6 / zoom);
    ego.scale.setScalar(scale);
    ego.position.y = 0.16;
    for (const { node, distance } of cues) {
      node.visible =
        (!stop || drive.remaining * unit > distance * scale * 0.65) &&
        !steps[0]?.turn &&
        (!steps.length || steps[0].length * unit > distance * scale * 0.65);
      node.position.copy(start).addScaledVector(rear, -distance * scale * 0.65);
      node.position.y = 0.06;
      node.scale.setScalar(1.45);
    }
    for (const { car } of traffic) car.visible = false;
    marker.visible = false;
    aerial.layers.set(0);
    aerial.layers.enable(2);
    renderer.render(scene, aerial);
    renderer.autoClear = false;
    renderer.clearDepth();
    aerial.layers.set(1);
    renderer.render(scene, aerial);
    renderer.autoClear = true;
    map.drawImage(surface, 0, 0, W, H, 0, 0, W, H);
    return (x, y, height = 0) => {
      scratch.set(-y * unit, height, -x * unit).project(aerial);
      return [((1 + scratch.x) * width) / 2, (1 - scratch.y) * 193];
    };
  };
}
