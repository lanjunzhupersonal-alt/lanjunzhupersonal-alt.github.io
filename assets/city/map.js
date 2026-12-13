// Two projections of the same illustrative stretch of Museum Mile.
// x follows Fifth Avenue south, y is the offset towards Madison Avenue.
const project = (street, x, y, z = 0) =>
  street
    ? [0.64 * x - 0.91 * y, -0.56 * x - 0.45 * y - z]
    : [0.5 * x - 0.9 * y, -0.9 * x - 0.5 * y];

function paint(street) {
  const sheet = document.createElement('canvas');
  sheet.width = 3800;
  sheet.height = 2730;
  const c = sheet.getContext('2d');
  c.setTransform(2, 0, 0, 2, 1970, 1780);
  const p = (...args) => project(street, ...args);
  let seed = 321;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function path(points, fill, stroke, size = 1) {
    c.beginPath();
    for (const v of points) c.lineTo(...v);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = size;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function rect(x, y, w, d, z = 0) {
    return [p(x, y, z), p(x + w, y, z), p(x + w, y + d, z), p(x, y + d, z)];
  }
  const line = (x, y, a, b, color, n) => path([p(x, y), p(a, b)], null, color, n);
  function oval(x, y, w, h, colour, angle = 0) {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#faf9f4';
  c.fillRect(-1200, -1200, 2400, 2400);
  path(rect(-1100, -1000, 2200, 1000), '#b9df99');
  for (let j = 0; j < 7; j++) {
    const a = [];
    for (let i = -940; i < 940; i += 4) a.push(p(i, -51 - 92 * j + 17 * Math.cos(i / 45 + j * 2)));
    path(a, null, '#eaf2ce', 5);
  }
  const lake = p(95, -288);
  for (const [pad, color] of [
    [12, '#9acc85'],
    [8, '#f3f4d3'],
    [3, '#76bddd'],
    [0, '#98d3f0'],
  ])
    oval(...lake, 206 + pad, 121 + pad, color, street ? -0.72 : -1.07);
  for (let i = 0; i < 1150; i++) {
    const x = random() * 1550 - 600,
      y = -random() * 600 - 20;
    if (((x - 95) / 223) ** 2 + ((y + 288) / 145) ** 2 < 1.08) continue;
    oval(...p(x, y), 6 + random() * 9, 6, '#79b9684a');
  }
  const road = street ? '#a0a7ad' : '#b7bdbe';
  for (let y = 0; y < 900; y += 156) {
    line(-950, y, 950, y, '#fff', street ? 47 : 31);
    line(-950, y, 950, y, road, street ? 31 : 22);
    if (street) {
      c.setLineDash([6, 5]);
      for (const offset of [-5, 5]) line(-950, y + offset, 950, y + offset, '#ffffffbd', 0.9);
      c.setLineDash([]);
    }
  }
  const objects = [];
  function tree(x, y, size) {
    const [a, b] = p(x, y);
    oval(a + 4, b + 1, size * 1.25, size * 0.56, '#3f652e36', 0.22);
    if (!street) return;
    objects.push({
      depth: b,
      draw() {
        c.fillStyle = '#9e8c76';
        c.fillRect(a - 1.5, b - size, 3, size);
        const grad = c.createRadialGradient(a - 3, b - 2 * size, 0, a, b - size * 1.6, size * 1.52);
        grad.addColorStop(0, random() > 0.5 ? '#cceba5' : '#bde591');
        grad.addColorStop(1, '#76a464');
        oval(a, b - size * 1.53, size, size * (1.04 + random() * 0.54), grad);
      },
    });
  }
  for (let i = 0; i < 530; i++) {
    const x = random() * 1400 - 520,
      y = -random() * 360 - 42;
    if (((x - 95) / 230) ** 2 + ((y + 288) / 155) ** 2 > 1 && !(x > 365 && x < 490 && y > -153))
      tree(x, y, 5 + random() * 10);
  }
  function building(x, y, w, d, h, feature = false) {
    const a = rect(x, y, w, d),
      b = rect(x, y, w, d, h);
    if (!street) {
      path(a, feature ? '#d9ccbf' : '#e8e5dd', '#d9d7d0', 0.7);
      return;
    }
    path(rect(x + h * 0.22, y - h * 0.12, w, d), '#656a7638');
    objects.push({
      depth: a[1][1],
      draw() {
        path([a[0], a[1], b[1], b[0]], feature ? '#c3b6a4' : '#c4c0ba');
        path([a[1], a[2], b[2], b[1]], feature ? '#d4cab9' : '#d9d6d1');
        path(b, feature ? '#fff4de' : random() > 0.45 ? '#edeae4' : '#f4efe8', '#ffffffb5', 0.8);
        if (h > 32) path(rect(x + 4, y + 5, w * 0.5, d * 0.43, h), '#dedbd4', '#f8f8f5', 1.2);
      },
    });
  }
  for (let x = -630; x < 900; x += 90) {
    line(x, 0, x, 900, '#fff', street ? 27 : 20);
    line(x, 0, x, 900, road, street ? 18 : 14);
    if (street) {
      for (const sign of [-1, 1])
        for (let j = -13; j < 14; j += 3) line(x + 13 * sign, j, x + 18 * sign, j, '#f9fafc', 1.55);
      for (let j = -8; j <= 8; j += 3) line(x + j, 19, x + j, 24, 'white', 1.45);
    }
    for (let y = 0; y < 730; y += 156) {
      if (street)
        for (let i = 0; i < 4; i++) {
          tree(x + 20 + i * 17, y + 22, 6 + random() * 4);
          if (!y) tree(x + 16 + i * 18, -26, 6 + random() * 6);
        }
      for (let j = 0; j < 4; j++) {
        const museum = !y && j === 0 && (x === 0 || x === 180);
        if (museum) {
          building(x + 16, 29, 58, 29, 27, true);
          continue;
        }
        for (let col = 0; col < 2; col++)
          building(
            x + 15 + col * 31,
            y + 28 + j * 28,
            27 + random() * 3,
            24 + random() * 3,
            10 + random() ** 2 * (j ? 61 : 23),
          );
      }
    }
  }
  building(367, -106, 115, 73, 24, true);
  building(391, -126, 67, 97, 38, true);
  objects.sort((a, b) => a.depth - b.depth).forEach((o) => o.draw());
  function label(text, x, y, angle, fill, size = 12) {
    c.save();
    c.translate(...p(x, y));
    c.rotate(angle);
    c.textAlign = 'center';
    c.font = '600 ' + size + 'px -apple-system, sans-serif';
    c.fillStyle = fill;
    c.fillText(text, 0, 4);
    c.restore();
  }
  for (let x = -450; x < 800; x += 180) {
    label('5th Ave', x + 45, 1, street ? -0.72 : -1.065, 'white', 14);
    label('Madison Ave', x + 48, 156, street ? -0.72 : -1.065, 'white');
    label('E ' + (90 - x / 90) + ' St', x, 78, street ? 0.46 : 0.51, 'white', 11);
  }
  label('Central Park', 235, -121, street ? -0.72 : -1.065, '#477c3c', 17);
  if (!street)
    for (const [name, x, y, color] of [
      ['Cooper Hewitt', 45, 40, '#c25182'],
      ['Guggenheim', 220, 45, '#b45281'],
      ['The Met', 430, -65, '#bf5e89'],
      ['Carnegie Hill', 134, 240, '#807969'],
      ['Upper East Side', 440, 245, '#807969'],
      ['Reservoir', 75, -270, '#457da3'],
      ['Café', 324, 117, '#c28039'],
      ['The Dalton School', 292, 300, '#94663c'],
    ]) {
      label(name, x, y, 0, color, 14);
    }
  return sheet;
}

export function createMap(canvas, street) {
  const sheet = paint(street),
    c = canvas.getContext('2d');
  const w = street ? 690 : 674,
    h = 386;
  canvas.width = w * 2;
  canvas.height = h * 2;
  c.scale(2, 2);
  return (drive, focusX, width = w, full = false) => {
    const { pose, steps, stop: target } = drive;
    const position = pose.x;
    if (canvas.width !== width * 2) {
      canvas.width = width * 2;
      c.scale(2, 2);
    }
    // Keep tappable places still between discoveries. On the centre display,
    // frame the whole proposed trip only after the driver accepts it.
    const path = [pose, ...steps.map((s) => s.to)];
    const focus = Math.max(position - 210, Math.min(position + 210, 93 + 0.55 * focusX));
    let [fx, fy] = project(street, focus, 0);
    let zoom = 1,
      ox = full ? width / 2 : 325,
      oy = 200;
    if (street) {
      fx -= pose.y * 0.44;
      fy -= pose.y * 0.33;
      oy -= Math.max(0, (focus - position) * 0.16);
    } else {
      const coords = path.map((p) => project(false, p.x, p.y));
      const xs = coords.map((p) => p[0]),
        ys = coords.map((p) => p[1]);
      const left = Math.min(...xs),
        right = Math.max(...xs),
        top = Math.min(...ys),
        bottom = Math.max(...ys);
      zoom = Math.min(1, 365 / Math.max(1, right - left), 276 / Math.max(1, bottom - top));
      fx = (left + right) / 2;
      fy = (top + bottom) / 2;
      ox = target ? 418 : 330;
      oy = target ? 192 : 253;
    }
    const point = (x, y = 0) => {
      const [px, py] = project(street, x, y);
      return [ox + (px - fx) * zoom, oy + (py - fy) * zoom];
    };
    const sx = ox - (fx + 985) * zoom,
      sy = oy - (fy + 890) * zoom;
    c.fillStyle = '#f0f2f4';
    c.fillRect(0, 0, width, h);
    c.drawImage(sheet, sx, sy, (sheet.width * zoom) / 2, (sheet.height * zoom) / 2);
    const [x, y] = point(pose.x, pose.y);
    const [aheadX, aheadY] = point(
      pose.x + Math.cos(pose.heading),
      pose.y + Math.sin(pose.heading),
    );
    const bearing = Math.atan2(aheadY - y, aheadX - x);

    if (street) {
      c.save();
      c.translate(x, y);
      c.rotate(bearing + Math.PI);
      c.shadowColor = '#303031aa';
      c.shadowBlur = 7;
      c.shadowOffsetY = 4;
      for (const [a, b, width, height, r, color] of [
        [-23, -9, 46, 21, 7, '#4c483e'],
        [-23, -11, 46, 20, 7, '#e6aa24'],
        [-17, -10, 31, 18, 6, '#293542'],
        [-9, -9, 20, 16, 4, '#121d29'],
        [13, -9, 6, 16, 2, '#101923'],
        [17, -9, 2, 6, 1, '#ff3743'],
        [17, 1, 2, 6, 1, '#ff3743'],
        [-22, -7, 3, 5, 1, '#fff'],
        [-22, 2, 3, 5, 1, '#fff'],
      ]) {
        c.beginPath();
        c.roundRect(a, b, width, height, r);
        c.fillStyle = color;
        c.fill();
        c.shadowBlur = 0;
        c.shadowOffsetY = 0;
      }
      c.restore();
      return point;
    }
    const route = target
      ? path.map((p) => point(p.x, p.y))
      : [point(position), point(630), point(630, 420)];
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    for (const v of route) c.lineTo(...v);
    for (const [width, col] of [
      [19, '#fff'],
      [16, '#1469d7'],
      [11, '#349aff'],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke();
    }
    if (target) {
      const [tx, ty] = point(target.x, target.side);
      c.beginPath();
      c.arc(tx, ty, 12, 0, Math.PI * 2);
      c.fillStyle = '#ff4945';
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = '#fff';
      c.stroke();
    }
    c.translate(x, y);
    c.rotate(bearing + Math.PI / 2);
    c.shadowColor = '#1661b46b';
    c.shadowBlur = 13;
    c.beginPath();
    c.arc(0, 0, 24, 0, Math.PI * 2);
    c.fillStyle = '#147efb';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = 'white';
    c.stroke();
    c.beginPath();
    c.moveTo(0, -15);
    c.lineTo(12, 12);
    c.lineTo(0, 7);
    c.lineTo(-12, 12);
    c.fillStyle = '#fff';
    c.fill();
    c.restore();
  };
}
