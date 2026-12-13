// Camera-space streetscape for the interactive concept. Units are metres.
// Project directly into the display canvas so the same frame also works in the mini cockpit.
export function createStreet(canvas) {
  const c = canvas.getContext('2d');
  const W = 674,
    H = 386;
  function shape(points, fill, stroke, line = 1) {
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = line;
      c.stroke();
    }
  }
  function gradient(y, a, b, h) {
    const grad = c.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, a);
    grad.addColorStop(1, b);
    return grad;
  }
  function oval(x, y, w, h, col) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    c.fill();
  }
  const sky = gradient(0, '#fcfdff', '#e5ecf2', H);
  const pavement = gradient(0, '#e6eaee', '#b8c0ca', H);
  const pathFill = gradient(48, '#61caff', '#0874ee', 205);
  const haze = gradient(6, '#f8fafc', '#f8fafc00', 107);
  const wrap = (x, n) => ((x % n) + n) % n;
  const profiles = new Map();
  let travelled;
  // Gradual bends shared by the lane markings, traffic and kerbs.
  function project(x, y, z) {
    const s = 535 / (z + 11.6);
    const bend = Math.sin(travelled / 55 + z / 46) * 0.0028 * z * z;
    return [369 + (x + bend) * s, 14 + (5.25 - y) * s];
  }
  function strip(x1, x2, start, end, color) {
    const left = [],
      right = [];
    for (let z = start; z < end; z += 3) {
      left.push(project(x1, 0, z));
      right.push(project(x2, 0, z));
    }
    shape([...left, project(x1, 0, end), project(x2, 0, end), ...right.reverse()], color);
  }
  function building(x, z, h) {
    const w = x > 0 ? 12 : -12;
    const a = project(x, 0, z),
      b = project(x, h, z),
      d = project(x, h, z + 10);
    shape([a, b, d, project(x, 0, z + 10)], '#e0e5ea');
    shape([a, b, project(x + w, h, z), project(x + w, 0, z)], '#f3f5f7');
    shape([b, d, project(x + w, h, z + 10), project(x + w, h, z)], '#fff');
    for (let y = 2; y < h - 1; y += 3)
      shape([project(x, y, z), project(x, y, z + 10)], null, '#f5f7f8', 0.8);
  }
  function tree(x, z) {
    const [a, b] = project(x, 0, z),
      s = 535 / (z + 11.6);
    oval(a, b, s * 1.1, s * 0.25, '#75828d25');
    shape([[a, b], project(x, 3, z)], null, '#acb6bf', s * 0.115);
    const [tx, ty] = project(x, 3.6, z);
    oval(tx, ty, s * 1.12, s * 1.44, gradient(ty - s, '#e8f0eb', '#b1c4bc', 2.35 * s));
  }
  function signal(z) {
    const s = 535 / (z + 11.6),
      pole = project(5.9, 5.25, z);
    shape([project(5.9, 0, z), pole, project(-1, 5.25, z)], null, '#8a959e', s * 0.1);
    for (const x of [0, 3.4]) {
      const [a, b] = project(x, 5.25, z);
      c.fillStyle = '#566067';
      c.beginPath();
      c.roundRect(a - 0.28 * s, b, 0.56 * s, s * 1.37, 0.1 * s);
      c.fill();
      for (let i = 0; i < 3; i++)
        oval(a, b + s * (0.28 + 0.41 * i), 0.147 * s, 0.147 * s, i === 2 ? '#26ed9b' : '#363e46');
    }
  }
  // A mesh built from cross sections across the body, glazing and panoramic roof.
  function car(x, z, ego = false, tall = false) {
    const s = 535 / (z + 11.6),
      roof = tall ? 1.72 : 1.49;
    const pt = (dx, y, dz) => project(x + dx, y, z + dz);
    const [a, b] = pt(0, 0, 0);
    c.save();
    c.shadowBlur = s * 0.34;
    c.shadowColor = '#1f2e3d73';
    c.shadowOffsetY = 0.13 * s;
    if (ego) oval(a, b, 1.01 * s, 0.98 * s, '#47525c64');
    else
      shape(
        [pt(-0.93, 0, -2.17), pt(0.93, 0, -2.17), pt(0.93, 0, 2.05), pt(-0.93, 0, 2.05)],
        '#37465853',
      );
    c.restore();
    const dark = ego ? '#182331' : '#77838f',
      trim = '#98a3af';
    const body = gradient(b - s * 1.6, '#e5e9ec', '#93a0ae', s * 2.6);
    for (const side of [-1, 1]) {
      for (const axle of [-1.43, 1.4]) {
        const [u, v] = pt(side * 0.84, 0.33, axle);
        oval(u, v, 0.132 * s, 0.4 * s, dark);
        shape(
          [
            pt(0.7 * side, 0.02, axle - 0.18),
            pt(0.95 * side, 0.02, axle - 0.18),
            pt(0.95 * side, 0.44, axle),
            pt(0.7 * side, 0.44, axle),
          ],
          dark,
        );
      }
    }
    if (ego) {
      // Rounded body panels in the local frame of the chase camera.
      c.save();
      c.translate(a, b);
      c.scale(s, s);
      function panel(d, col, stroke, weight = 0.012) {
        if (!profiles.has(d)) profiles.set(d, new Path2D(d));
        const p = profiles.get(d);
        c.fillStyle = col;
        c.fill(p);
        if (stroke) {
          c.lineWidth = weight;
          c.strokeStyle = stroke;
          c.stroke(p);
        }
      }
      for (const sign of [-1, 1]) {
        c.save();
        c.scale(sign, 1);
        c.fillStyle = '#181e25';
        c.beginPath();
        c.roundRect(0.786, 0.42, 0.307, 0.704, 0.083);
        c.fill();
        panel('M.78 -1.23 L1.12 -1.34 C1.34 -1.35 1.3 -1.12 1.1 -1.13 L.79 -1.1Z', dark);
        panel('M1.05 -1.26 Q1.13 -1.44 1.25 -1.26Z', '#e2e8f0');
        c.restore();
      }
      const paint = c.createLinearGradient(-1, 0, 1, 0);
      for (const [p, col] of [
        [0, '#8696a4'],
        [0.08, '#f3f8ff'],
        [0.28, '#c5d0db'],
        [0.7, '#dde6ef'],
        [0.93, '#fff'],
        [1, '#8c9baa'],
      ])
        paint.addColorStop(p, col);
      panel(
        'M-1.08 .9 Q-1.2 .77 -1.12 -.02 L-.96 -1.17 Q-.96 -1.92 -.63 -2.01 Q0 -2.12 .63 -2.01 Q.96 -1.92 .96 -1.17 L1.12 -.02 Q1.2 .77 1.08 .9 Q1 .99 .83 1 L-.83 1 Q-1 .99 -1.08 .9Z',
        paint,
        '#737f8f',
      );
      panel(
        'M-.97 -.17 L-.84 -1.48 Q-.84 -1.82 -.65 -1.89 Q0 -2 .65 -1.89 Q.84 -1.82 .84 -1.48 L.97 -.17Z',
        gradient(-1.92, '#586676', '#111827', 1.76),
      );
      panel('M-.89 -.06 L-.81 -1.31 Q-.7 -1.41 0 -1.41 Q.7 -1.41 .81 -1.31 L.89 -.06Z', paint);
      panel(
        'M-.73 -1.28 Q0 -1.38 .73 -1.28 L.77 -.53 Q0 -.6 -.77 -.53Z',
        gradient(-1.3, '#1b2735', '#344455', 0.74),
      );
      panel(
        'M-.89 -.47 Q0 -.56 .89 -.47 L1.04 .24 Q.96 .39 0 .37 Q-.96 .39 -1.04 .24Z',
        gradient(-0.5, '#435366', '#0c1420', 0.82),
      );
      panel('M-.92 -.49 Q0 -.59 .92 -.49 L.86 -.39 Q0 -.43 -.86 -.39Z', '#f2f6fa');
      panel('M-.47 -.394 L.47 -.394 L.43 -.354 L-.43 -.354Z', '#bc2b39');
      panel('M-1.12 .28 Q0 .36 1.12 .28 L1.01 .53 Q0 .49 -1.01 .53Z', '#27323d');
      panel(
        'M-1.084 .323 Q0 .414 1.084 .323 L.99 .475 L.76 .46 L.71 .404 Q0 .43 -.71 .404 L-.76 .46 L-.99 .475Z',
        '#fa2738',
      );
      panel(
        'M-1.105 .544 L-.82 .751 L.82 .751 L1.105 .544 L1.07 .862 Q.95 1 0 1 Q-.95 1 -1.07 .862Z',
        '#323c45',
      );
      panel('M-.73 .84 L.73 .84 L.57 .97 L-.57 .97Z', '#6b7986');
      panel('M-.27 .532 L.27 .532 L.27 .704 L-.27 .704Z', '#f4f7fa', '#9ba8b7');
      c.restore();
      return;
    }
    const bands = [
      [2.26, 0.56, 0.82],
      [2.07, 0.85, 0.96],
      [1.35, 0.95, 0.97],
      [0.69, roof - 0.04, 0.77],
      [0.4, roof, 0.8],
      [-1.1, roof, 0.8],
      [-1.42, roof - 0.055, 0.85],
      [-2.03, 0.98, 0.94],
      [-2.23, 0.76, 0.96],
      [-2.28, 0.4, 0.92],
      [-2.16, 0.22, 0.85],
    ];
    const section = ([d, h, w], side) => pt(w * side, h, d);
    const colours = [body, body, dark, body, '#cdd4db', body, dark, body, body, trim];
    for (let i = 0; i < bands.length - 1; i++) {
      const front = bands[i],
        back = bands[i + 1];
      for (const side of [-1, 1]) {
        shape(
          [
            section(front, side),
            section(back, side),
            pt(0.94 * side, 0.28, back[0]),
            pt(0.94 * side, 0.28, front[0]),
          ],
          trim,
        );
        if (i >= 2 && i <= 6)
          shape(
            [
              section(front, side),
              section(back, side),
              pt(0.96 * side, 0.93, back[0]),
              pt(0.96 * side, 0.93, front[0]),
            ],
            dark,
          );
      }
      shape(
        [section(front, -1), section(front, 1), section(back, 1), section(back, -1)],
        colours[i],
        colours[i],
        0.65,
      );
    }
    for (const side of [-1, 1]) {
      shape(
        [
          pt(0.7 * side, roof, 0.5),
          pt(0.8 * side, roof, 0.5),
          pt(0.8 * side, roof, -1.14),
          pt(0.7 * side, roof, -1.14),
        ],
        body,
      );
      const [u, v] = pt(side * 1.01, 1, 0.76);
      oval(u, v, 0.138 * s, 0.067 * s, trim);
    }
    shape(
      [
        pt(-0.73, roof - 0.09, -1.53),
        pt(0.73, roof - 0.09, -1.53),
        pt(0.82, 1.02, -1.99),
        pt(-0.82, 1.02, -1.99),
      ],
      gradient(b - s * 1.05, trim, dark, 0.9 * s),
    );
    const rear = (w, y, h, col) =>
      shape([pt(-w, y, -2.24), pt(w, y, -2.24), pt(w, y - h, -2.24), pt(-w, y - h, -2.24)], col);
    rear(0.91, 0.86, 0.15, dark);
    rear(0.88, 0.823, 0.053, '#ab5558');
    rear(0.225, 0.626, 0.147, '#d5dce3');
    rear(0.76, 0.33, 0.095, dark);
    for (const side of [-1, 1])
      shape(
        [pt(0.88 * side, 0.81, -2.24), pt(0.63 * side, 0.81, -2.24), pt(0.82 * side, 0.68, -2.24)],
        '#bb6367',
      );
  }
  return (position, target) => {
    travelled = (position + 40) * 0.62;
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    strip(-5.6, 5.6, -5, 93, pavement);
    for (const side of [-1, 1]) {
      strip(side * 5.5, side * 5.65, -5, 94, '#fff');
      strip(side * 5.65, side * 9, -5, 94, '#dfe4e8');
      for (let i = 0; i < 16; i++) {
        const z = wrap(i * 6 - travelled, 96) - 5;
        strip(side * 1.83, side * 1.94, z, z + 3.1, '#ffffffef');
      }
    }
    const junction = wrap(32 - travelled, 62) - 4;
    for (let i = -5; i <= 5; i++) strip(i - 0.31, i + 0.31, junction, junction + 2.8, '#ffffffa1');
    const limit = target ? Math.min(84, Math.abs(target.x - position) * 3) : 84;
    if (limit > 0) strip(-0.97, 0.97, 0, limit, pathFill);
    const scene = [];
    for (let i = 0; i < 9; i++) {
      const z = wrap(i * 11 - travelled, 99) - 3;
      scene.push([z, () => building(-9.4, z, 9 + 5 * Math.cos(i * 3))]);
      for (const side of [-1, 1]) scene.push([z, () => tree(side * 6.9, z)]);
    }
    scene.push([junction, () => signal(junction + 3)]);
    for (const [lane, base, relative, tall] of [
      [-3.7, 5, 0.13, false],
      [3.7, 10, -0.31, true],
      [0, 23, 0.04, false],
      [-3.7, 25, 0.13, true],
      [3.7, 36, -0.31, false],
      [-3.7, 48, 0.13, false],
      [3.7, 58, -0.31, true],
    ]) {
      const z = wrap(base + relative * travelled + 6, 68) - 6;
      if (z > -5) scene.push([z, () => car(lane, z, false, tall)]);
    }
    scene.push([0, () => car(0, 0, true, true)]);
    scene.sort((a, b) => b[0] - a[0]).forEach(([, paint]) => paint());
    c.fillStyle = haze;
    c.fillRect(0, 0, W, 152);
    if (limit < 45) {
      const [a, b] = project(Math.sign(target.side) * 3, 0, limit);
      shape(
        [
          [a, b],
          [a, b - 42],
        ],
        null,
        '#fff',
        5,
      );
      oval(a, b - 42, 15, 15, '#fff');
      oval(a, b - 42, 12, 12, '#f54c43');
      oval(a, b - 42, 4, 4, 'white');
    }
  };
}
