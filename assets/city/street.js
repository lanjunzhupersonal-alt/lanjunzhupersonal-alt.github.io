import * as T from '../bellows-lab/three/three.module.min.js';
import { metresPerUnit as unit } from './route.js?v=drive3';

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
function vehicle(primary) {
  const group = new T.Group(),
    paint = finish(primary ? 0xf4f7fc : 0xbdc8d3, true);
  const glass = finish(primary ? 0x132234 : 0x738294, true),
    base = primary ? 0x162231 : 0x607080;
  shadow(group, 3.65, 7.55);
  shadow(group, 2.95, 6.55);
  shell(group, finish(base), [
    [0.16, 0.78, -2.04, 2.1, 5],
    [0.23, 0.93, -2.2, 2.29, 6],
    [0.35, 0.95, -2.2, 2.32, 6],
    [0.41, 0.94, -2.21, 2.28, 6],
  ]);
  shell(group, paint, [
    [0.34, 0.94, -2.2, 2.31, 6],
    [0.4, 0.97, -2.3, 2.36, 6],
    [0.5, 0.99, -2.34, 2.38, 6],
    [0.62, 1, -2.33, 2.33, 6],
    [0.84, 1, -2.31, 2.32, 6],
    [0.96, 0.98, -1.77, 2.33, 6],
    [1.01, 0.96, -1.33, 2.29, 5],
    [1.06, 0.9, -1.22, 2.08],
    [1.07, 0.01, 0, 0.01],
  ]);
  shell(group, glass, [
    [1, 0.939, -1.36, 2.25, 5],
    [1.07, 0.915, -1.29, 2.19, 5],
    [1.46, 0.796, -0.57, 1.54, 5],
    [1.52, 0.745, -0.38, 1.36],
    [1.56, 0.56, -0.26, 1.14],
    [1.57, 0.01, 0.2, 0.3],
  ]);
  shell(group, paint, [
    [1.45, 0.808, -0.53, 1.6, 5],
    [1.49, 0.81, -0.49, 1.67, 5],
    [1.51, 0.784, -0.46, 1.58, 5],
    [1.535, 0.73, -0.33, 1.24, 5],
    [1.54, 0.01, 0.1, 0.2],
  ]);
  shell(group, glass, [
    [1.5, 0.743, -0.48, 1.51, 5],
    [1.56, 0.68, -0.35, 1.32, 5],
    [1.584, 0.49, -0.21, 1.1, 5],
    [1.59, 0.01, 0.13, 0.15],
  ]);
  const light = (color, x, y, z, w, h, d) => {
    const m = part(group, box, new T.MeshBasicMaterial({ color }), x, y, z);
    m.scale.set(w, h, d);
    return m;
  };
  shell(group, finish(base), [
    [0.789, 1.001, -2.27, 2.326, 6],
    [0.825, 1.006, -2.3, 2.348, 6],
    [0.95, 0.99, -1.74, 2.346, 6],
  ]);
  const lens = new T.MeshBasicMaterial({ color: primary ? 0xff2942 : 0xbc737c });
  shell(group, lens, [
    [0.877, 1.008, -2.06, 2.36, 6],
    [0.912, 1.006, -1.98, 2.36, 6],
  ]);
  block(group, primary ? 0x3c4857 : 0x8694a3, 0, 0.648, 2.335, 0.48, 0.155, 0.019);
  for (const side of [-1, 1]) {
    light(primary ? 0xff3548 : 0xb55b64, side * 0.682, 0.85, 2.32, 0.259, 0.06, 0.053);
    light(0xad3244, side * 0.708, 0.415, 2.31, 0.18, 0.032, 0.059);
    block(group, base, side * 0.967, 1.083, -0.69, 0.26, 0.072, 0.153);
    block(group, primary ? 0xe2ebf8 : 0xb1bcc7, side * 1.024, 1.135, -0.69, 0.19, 0.058, 0.14);
    for (const z of [-1.48, 1.49]) {
      const tyre = part(
        group,
        new T.CylinderGeometry(0.343, 0.343, 0.216, 24),
        finish(base),
        side * 0.851,
        0.343,
        z,
      );
      tyre.rotation.z = Math.PI / 2;
      const rim = part(
        group,
        new T.CylinderGeometry(0.238, 0.238, 0.242, 20),
        finish(0x9aa4b3, true),
        side * 0.851,
        0.343,
        z,
      );
      rim.rotation.z = Math.PI / 2;
    }
  }
  return group;
}
function populate(scene) {
  const batches = new Map(),
    matrix = new T.Matrix4(),
    sphere = new T.IcosahedronGeometry(1, 1);
  function add(color, x, y, z, w, h, d, geo = box) {
    const key = color + geo.uuid;
    if (!batches.has(key)) batches.set(key, { geo, color, items: [] });
    matrix.makeScale(w, h, d);
    matrix.setPosition(x, y, z);
    batches.get(key).items.push(matrix.clone());
  }
  const span = 156 * unit,
    length = 90 * unit;
  // Avenue and cross streets, clipped sidewalks and blocks. One draw call per finish.
  add(0x9faebf, 0, -0.25, -160, 520, 0.5, 890);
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
    for (const x of [-span / 2, span / 2, -1.5 * span]) {
      add(0xdce1e7, x, 0.075, z - length / 2, span - 11.55, 0.15, length - 10);
      add(0xeef1f6, x, 0.16, z - length / 2, span - 12, 0.05, length - 10.5);
      if (x > 0) {
        add(0xd6e4dc, x, 0.2, z - length / 2, span - 17, 0.06, length - 13);
      } else {
        for (let j = 0; j < 6; j++) {
          const w = 13.7,
            h = 8 + Math.abs(Math.sin(i * 4 + j * 17)) * 18,
            px = x - 36 + 14.45 * j;
          add(j % 2 ? 0xe2e8ef : 0xf3f5f9, px, 0.2 + h / 2, z - length / 2, w, h, length - 20);
          add(0xf7f9fc, px, h + 1.5, z - length / 2, w * 0.77, 3, length - 25);
          for (let k = 0; k < 5; k++)
            add(0xd6dfe9, px, 1.5 + 2.28 * k, z - length / 2, w + 0.04, 0.22, length - 19.95);
        }
      }
    }
    for (const x of [8.4, -8.4, -span + 8.4, -span - 8.4]) {
      for (let j = 0; j < 5; j++) {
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
  for (const { geo, color, items } of batches.values()) {
    const mesh = new T.InstancedMesh(geo, finish(color), items.length);
    items.forEach((m, i) => mesh.setMatrixAt(i, m));
    scene.add(mesh);
  }
}
export function createStreet(canvas) {
  const surface = document.createElement('canvas');
  const context = surface.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas: surface, context, antialias: true });
  renderer.setSize(1200, 772, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 600 / 386, 0.15, 115);
  scene.background = new T.Color(0xf5f8fc);
  scene.fog = new T.FogExp2(0xf5f8fc, 0.024);
  scene.add(new T.HemisphereLight(0xfffdf9, 0xb8c5db, 2.03));
  const sun = new T.DirectionalLight(0xfffbf2, 1.95);
  sun.position.set(-7, 13, -6);
  scene.add(sun);
  populate(scene);
  const ego = vehicle(true),
    other = vehicle(false);
  scene.add(ego);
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
  return (drive) => {
    const { pose, steps, stop, odometer } = drive;
    const start = world(pose);
    ego.position.copy(start);
    ego.rotation.y = pose.heading;
    const rear = new T.Vector3(0, 0, 1).applyQuaternion(ego.quaternion);
    camera.position.copy(start).addScaledVector(rear, 9.8);
    camera.position.x += 0.97 * rear.z;
    camera.position.z -= 0.97 * rear.x;
    camera.position.y = 5.12;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(-0.29, pose.heading + 0.086, 0);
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
    }
    ribbon(pose);
    if (stop) steps.forEach((s) => ribbon(s.to));
    else ribbon({ ...pose, x: pose.x + 150 });
    vertices.needsUpdate = true;
    geometry.setDrawRange(0, (n - 2) * 3);
    marker.visible = !!stop;
    if (stop) marker.position.copy(world({ x: stop.x, y: Math.sign(stop.side) * 5.96 }));
    renderer.render(scene, camera);
    out.drawImage(surface, 0, 0, 674, 386);
  };
}
