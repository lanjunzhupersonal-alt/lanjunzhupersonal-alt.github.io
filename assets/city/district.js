// The model uses metres. Fifth Avenue runs along -Z, the park is on the +X side.
import * as T from '../bellows-lab/three/three.module.min.js';
import { metresPerUnit as unit } from './route.js?v=mile4';

export function district(add) {
  const drum = new T.CylinderGeometry(1, 1, 1, 64);
  const post = new T.CylinderGeometry(1, 1, 1, 10);
  const treeTop = new T.IcosahedronGeometry(1, 1);
  const hip = new T.CylinderGeometry(0.68, 1, 1, 4, 1, false, Math.PI / 4);
  const bead = new T.SphereGeometry(1, 12, 8);
  const arch = new T.CylinderGeometry(1, 1, 1, 28, 1, false, -Math.PI / 2, Math.PI);
  const ivory = 0xfff8e9,
    stone = 0xebd8bc,
    linen = 0xfff3db,
    zinc = 0x505c6e,
    glass = 0x57758b;
  let seed = 502;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  function tree(x, z, r) {
    const height = r * (1.28 + rand() * 0.45);
    add(0x948e80, x, height * 0.46, z, 0.1 * r, height, 0.1 * r, post);
    add(
      [0x85b798, 0x9ec795, 0xa9cc95, 0x81b197, 0x97c5a0][Math.floor(rand() * 5)],
      x,
      height,
      z,
      r,
      r * 1.21,
      r,
      treeTop,
    );
  }
  function estate() {
    const z = -45 * unit;
    // Carnegie Mansion, limestone rustication, brick upper stories and a mansard.
    add(0xc4dbab, -33, 0.22, z, 45, 0.09, 48);
    add(0xf2e5d1, -23, 0.3, z + 6, 30, 0.13, 33);
    add(stone, -29, 3.25, z + 4, 29, 6, 35);
    add(0xb67760, -29, 10.9, z + 4, 28.6, 9.6, 34.5);
    for (const y of [1, 5.8, 11, 15.55, 16.4]) add(linen, -29, y, z + 4, 29.65, 0.52, 35.4);
    add(zinc, -29, 19, z + 4, 20.6, 4.9, 24.7, hip);
    add(0x707988, -29, 21.5, z + 4, 20, 0.24, 24);
    for (const sign of [-1, 1]) {
      const p = z + 4 + sign * 12;
      add(stone, -14.35, 8.2, p, 2, 16, 7.6);
      add(zinc, -15.6, 18.4, p, 4.2, 4, 5.8, hip);
      for (const dx of [-38, -20]) {
        add(0xae6651, dx, 20, p, 1.85, 6.95, 2.4);
        add(linen, dx, 23.47, p, 2.27, 0.47, 2.9);
      }
    }
    for (let i = -4; i <= 4; i++) {
      const p = z + 4 + i * 3.78;
      const x = Math.abs(i) === 3 ? -13.28 : Math.abs(i) === 4 ? -13.28 : -14.45;
      for (const h of [3.4, 8.56, 13.3]) {
        add(ivory, x, h, p, 0.76, 3.54, 2.18);
        add(0x465468, x + 0.42, h, p, 0.24, 2.96, 1.61);
        add(linen, x + 0.57, h, p, 0.17, 3, 0.14);
        add(linen, x + 0.54, h - 1.68, p, 0.51, 0.26, 2.4);
      }
      if (i % 2 === 0) {
        add(ivory, -16.7, 18.45, p, 2.8, 2.8, 2.55);
        add(zinc, -16.7, 19.94, p, 3, 0.46, 2.96);
        add(glass, -15.2, 18.43, p, 0.14, 2.17, 1.71);
      }
    }
    for (let i = 0; i < 7; i++)
      for (const h of [3.4, 8.56, 13.3]) {
        add(linen, -17 - i * 4, h, z + 21.37, 2.4, 3.4, 0.64);
        add(zinc, -17 - i * 4, h, z + 21.74, 1.67, 2.88, 0.25);
      }
    for (let j = 0; j < 5; j++)
      add(linen, -12.85 + j * 0.74, 1.45 - j * 0.22, z + 4, 1, 0.46, 8 + j * 0.68);
    for (const d of [-3, -1, 1, 3]) add(ivory, -12.94, 4, z + 4 + d, 0.35, 5.7, 0.35, post);
    add(linen, -13.65, 6.81, z + 4, 4, 0.71, 8.9);
    add(0x426b63, -13.65, 7.28, z + 4, 3.9, 0.35, 8.7);
    for (let i = 0; i < 6; i++) tree(-13 - 6 * i, z - 19.5, 2.15);
    add(0x76a984, -26, 0.75, z - 16, 27, 1, 1.3);
  }
  function guggenheim() {
    const z = -225 * unit;
    // Frank Lloyd Wright's tapering rotunda and smaller monitor, backed by the annex.
    const chalk = 0xfffdf4,
      reveal = 0x738591;
    add(chalk, -29, 2.3, z, 34, 4.4, 44);
    add(0xd9d8d2, -44, 17, z, 10, 33.8, 42);
    for (let i = 0; i < 7; i++) {
      add(0xf0efea, -38.9, 8 + i * 4, z, 1, 3.44, 41.5);
      add(0x95a0ab, -39, 6 + i * 4, z, 1, 0.6, 41.6);
    }
    add(chalk, -44, 34.27, z, 10.4, 0.68, 42.5);
    add(chalk, -29, 6, z + 14, 8, 11, 8, drum);
    add(reveal, -29, 11.6, z + 14, 7.6, 1.15, 7.6, drum);
    add(chalk, -29, 12.53, z + 14, 8.3, 0.92, 8.3, drum);
    add(glass, -29, 13.1, z + 14, 4.8, 0.35, 4.8, drum);
    const x = -25.5,
      p = z - 6.5;
    add(reveal, x, 3, p, 10.2, 5.5, 10.2, drum);
    for (let i = 0; i < 6; i++) {
      const y = 4.9 + i * 3.13,
        r = 10.45 + i * 0.8;
      add(reveal, x, y, p, r - 0.2, 1, r - 0.2, drum);
      add(chalk, x, y + 1.73, p, r, 2.76, r, new T.CylinderGeometry(1 + 0.81 / r, 1, 1, 72));
      add(0xfffcf3, x, y + 3.07, p, r + 0.9, 0.24, r + 0.9, drum);
    }
    add(chalk, x, 24.26, p, 15.52, 1.28, 15.52, drum);
    add(0xdedfd9, x, 24.99, p, 13.6, 0.28, 13.6, drum);
    add(chalk, x, 25.39, p, 8.85, 0.82, 8.85, drum);
    add(0x95c5d6, x, 25.89, p, 7.55, 0.58, 7.55, drum);
    for (let i = 0; i < 6; i++)
      add(chalk, x, 26.25, p, 0.28, 0.19, 15.1, undefined, (Math.PI * i) / 6);
    add(chalk, x, 26.48, p, 1.58, 0.51, 1.58, drum);
    add(chalk, -13.4, 4.43, z + 10, 6, 0.88, 22);
    add(glass, -11.9, 2.35, z + 12, 0.4, 3.47, 14);
  }
  function met() {
    const z = -425 * unit;
    add(0xf0e4cc, 57, 0.37, z, 100, 0.36, 112);
    add(stone, 62, 8, z, 67, 15.5, 113);
    add(linen, 61, 16, z, 69, 0.93, 114);
    for (const s of [-1, 1]) {
      const p = z + s * 38;
      add(0xd2b698, 27, 9.5, p, 11, 18, 34);
      add(linen, 27, 18.74, p, 12, 1.2, 34);
      for (let j = -4; j <= 4; j++) {
        add(glass, 21.43, 9.1, p + j * 3.55, 0.41, 9.1, 2);
        add(linen, 20.87, 9.8, p + j * 3.55 + 1.67, 1.2, 14.1, 0.95);
      }
      add(stone, 30, 11, z + s * 52, 22, 21, 13);
      add(linen, 30, 21.76, z + s * 52, 23, 0.92, 14);
      add(0xc9ded9, 14, 0.68, p, 7, 0.23, 13);
      for (let i = 0; i < 5; i++) tree(15, z + s * (25 + 6.8 * i), 2);
      for (let i = 0; i < 3; i++) {
        const roof = 46 + i * 17;
        add(0x8eb4bb, roof, 17.64, p, 9.7, 3.33, 25);
        for (let j = -3; j <= 3; j++) add(ivory, roof, 19.39, p + j * 3.55, 9.84, 0.25, 0.28);
      }
    }
    // Three high entrance arches, paired columns and the Fifth Avenue stairs.
    add(stone, 31, 13, z, 23, 25, 46);
    for (let i = 0; i < 12; i++) add(linen, 9 + i * 0.91, 0.52 + i * 0.26, z, 1.08, 0.42, 33);
    for (const i of [-1, 0, 1]) {
      const p = z + i * 12.2;
      add(zinc, 19.4, 9, p, 0.5, 11, 7.1);
      add(zinc, 19.35, 14.46, p, 3.55, 0.48, 3.55, arch, 0, -Math.PI / 2, Math.PI / 2);
      for (let j = -1; j <= 1; j++) add(0xb69a7c, 19.04, 10, p + j * 1.9, 0.26, 12, 0.21);
      add(linen, 18.95, 13.62, p, 0.47, 0.52, 7.3);
      add(0xb9cece, 31, 25.41, p, 7.22, 4, 5.8, bead);
    }
    for (const j of [-1.5, -0.5, 0.5, 1.5])
      for (const k of [-1, 1]) {
        const p = z + j * 12.2 + k * 1.23;
        add(linen, 18, 12, p, 0.86, 17.5, 0.86, post);
        for (const y of [3.68, 4.65, 19.89, 20.7]) add(ivory, 18, y, p, 2.2, 0.64, 2.22);
      }
    for (const y of [21.51, 24.58, 25.63]) add(linen, 29.8, y, z, 26.26, 0.72, 47.5);
    for (const i of [-1, 1]) add(0xd44442, 17.42, 13, z + i * 21.42, 0.21, 12.5, 2.86);
  }
  function park() {
    add(0xc5e1be, 399.5, 0.18, -130, 782, 0.16, 1600);
    const cx = 155,
      cz = -62;
    for (const [r, y, col] of [
      [1.068, 0.29, 0xa7cdac],
      [1.039, 0.31, 0xf4efdd],
      [1.014, 0.33, 0x86c8da],
      [1, 0.35, 0x97d6e8],
      [0.96, 0.37, 0x90cfe7],
    ])
      add(col, cx, y, cz, 102 * r, 0.035, 138 * r, new T.CylinderGeometry(1, 1, 1, 112));
    for (let i = 0; i < 18; i++) {
      const t = (i / 18) * Math.PI * 2;
      add(
        0xb6e2eb,
        cx + Math.sin(t) * 85,
        0.41,
        cz + Math.cos(t) * 102,
        1 + rand() * 2,
        0.05,
        5 + rand() * 6,
        bead,
      );
    }
    for (let j = 0; j < 3; j++) {
      let prev = 0;
      for (let z = -520; z < 346; z += 4) {
        const x = 21 + Math.sin(z / 24 + j * 2) * 6 + j * 15;
        if (prev && !(z < -232 && z > -350))
          add(
            0xfaf0d8,
            (x + prev) / 2,
            0.28,
            z - 2,
            2,
            0.025,
            Math.hypot(x - prev, 4) + 0.31,
            undefined,
            Math.atan2(x - prev, 4),
          );
        prev = x;
      }
    }
    for (let i = 0; i < 1350; i++) {
      const x = 13 + rand() * 253,
        z = 235 - rand() * 710;
      if (((x - cx) / 111) ** 2 + ((z - cz) / 149) ** 2 < 1 || (x < 112 && z < -230 && z > -348))
        continue;
      tree(x, z, 1.6 + rand() * 3.69);
    }
  }
  // Cool, low-contrast massing keeps the three landmark silhouettes legible.
  function blocks() {
    for (let i = -4; i <= 9; i++) {
      const z = -(i + 0.5) * 90 * unit;
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < 5; j++) {
          if (!k && (i === 0 || i === 2) && j < 2) continue;
          const x = -(k * 156 * unit + 19.6 + 16.65 * j);
          for (const side of [-1, 1]) {
            const p = z + side * 10.64,
              h = (k ? 15 : 10) + rand() ** 2 * 20;
            const color = [0xe1e7ee, 0xdee4eb, 0xe3e4e5, 0xdce3e7][Math.floor(rand() * 4)];
            add(color, x, h / 2, p, 15.41, h, 20.58);
            add(0xf7f9fc, x, h, p, 15.76, 0.57, 20.89);
            add(0xcdd6e0, x, h + 0.31, p, 13.96, 0.15, 19.4);
            add(
              0xeff3f8,
              x - 2,
              h + 1.17,
              p + 3,
              5 + rand() * 5,
              1.85 + rand() * 1.5,
              5 + rand() * 6,
            );
            add(0xe7edf3, x + 3, h + 0.78, p - 6, 5, 0.93, 4);
            for (let y = 3.18; y < h - 1; y += 3.68) add(0xc4d0db, x, y, p, 15.48, 0.9, 20.63);
            for (const dx of [-5, -1.8, 1.8, 5])
              add(color, x + dx, h / 2, p + side * 10.31, 1.06, h, 0.19);
            for (const dz of [-7, -2, 3, 8]) add(color, x + 7.71, h / 2, p + dz, 0.21, h, 1.25);
          }
        }
      }
    }
  }
  // A lighter silhouette at the edge of the city at overview zoom.
  for (let i = -10; i < 13; i++) {
    for (let j = 0; j < 7; j++) {
      if (i >= -4 && i <= 9 && j < 3) continue;
      const x = -(j + 0.5) * 156 * unit,
        z = -(i + 0.5) * 90 * unit;
      add(0xe5ecf0, x, 0.09, z, 94, 0.18, 51);
      for (let k = -2; k <= 2; k++) {
        const h = 11 + rand() * 19;
        add(0xdce4ed, x + k * 17, h / 2, z, 16, h, 40);
        add(0xf4f7fa, x + k * 17, h, z, 16.35, 0.55, 40.35);
      }
    }
  }
  blocks();
  park();
  estate();
  guggenheim();
  met();
}
