// A schematic of Museum Mile. Distances and times belong to the prototype.
export const car = [-182, 140];
const avenue = 140;
const block = 90;
const project = ([x, y], height = 0) => [
  380 + x * 0.88 + y * 0.75,
  244 - x * 0.42 + y * 0.58 - height,
];

export function routeTo([x, y], alternate) {
  const turn = x + (alternate ? -block : 0);
  const path = [car, [turn, avenue], [turn, 0]];
  if (alternate) path.push([x, 0]);
  if (y) path.push([x, y]);
  return path;
}

function drawDistrict(ctx) {
  let seed = 325;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (list) => list[Math.floor(random() * list.length)];
  function shape(points, fill, stroke, weight = 1) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  const line = (a, b, color, width) => shape([project(a), project(b)], null, color, width);
  const lot = (x, y, w, d, h = 0) =>
    [
      [x, y],
      [x + w, y],
      [x + w, y + d],
      [x, y + d],
    ].map((p) => project(p, h));
  ctx.fillStyle = '#1c2c40';
  ctx.fillRect(-800, -800, 2400, 2200);
  shape(lot(-980, -750, 1960, 750), '#123738');
  // Winding paths and tree canopy along the edge of Central Park.
  for (let j = 0; j < 7; j++) {
    const path = [];
    for (let x = -900; x <= 900; x += 6)
      path.push(project([x, -27 - j * 90 + 14 * Math.sin(x / 37 + j)]));
    shape(path, null, '#315050', 2);
  }
  for (let i = 0; i < 5800; i++) {
    const [x, y] = project([random() * 1750 - 875, -random() * 640 - 9]);
    ctx.fillStyle = pick(['#113333', '#1c4442', '#153b3c', '#1c4243', '#28514d']);
    ctx.beginPath();
    ctx.arc(x, y, 2 + random() * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(73, 78, 258, 107, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#102c44';
  ctx.fill();
  ctx.strokeStyle = '#446065';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let y = 0; y < 850; y += avenue) {
    line([-1000, y], [1000, y], '#35475c', 17);
    line([-1000, y], [1000, y], '#243549', 14);
    line([-1000, y], [1000, y], '#607188', 0.6);
  }
  for (let x = -945; x < 950; x += block) {
    line([x, 0], [x, 850], '#34465c', 10);
    line([x, 0], [x, 850], '#26374b', 8);
    if (x === -45 || x === 315) line([x, 0], [x, -158], '#3a535b', 5);
  }
  const buildings = [];
  for (let x = -945; x < 950; x += block) {
    for (let y = 0; y < 820; y += avenue) {
      shape(lot(x + 6, y + 10, 78, 120), '#172333', '#405268', 0.8);
      for (let j = 0; j < 2; j++) {
        const count = 3 + Math.floor(random() * 4);
        for (let k = 0; k < count; k++) {
          const left = x + 9 + j * 37,
            top = y + 13 + (k * 114) / count;
          const height = 5 + random() ** 2 * 43;
          buildings.push({
            left,
            top,
            w: 27 + random() * 9,
            d: 114 / count - 2,
            height,
            depth: project([left, top])[1],
          });
        }
      }
    }
  }
  buildings.sort((a, b) => a.depth - b.depth);
  for (const { left, top, w, d, height } of buildings) {
    const base = lot(left, top, w, d),
      roof = lot(left, top, w, d, height);
    shape([base[0], base[3], roof[3], roof[0]], '#162335');
    shape([base[2], base[3], roof[3], roof[2]], '#233449');
    for (let z = 3; z < height - 1; z += 4) {
      const a = project([left + 2, top + d], z),
        b = project([left + w - 2, top + d], z);
      shape([a, b], null, '#1a2a3e', 1.1);
      if (random() > 0.52) {
        const mid = left + 4 + random() * (w - 10);
        shape([project([mid, top + d], z), project([mid + 3, top + d], z)], null, '#bcaa84', 1);
      }
    }
    shape(roof, pick(['#35475a', '#3d5065', '#314257', '#293d52', '#405268']), '#4a6074', 0.65);
    if (random() > 0.38)
      shape(lot(left + 4, top + 4, w * 0.36, d * 0.37, height), '#293b4f', '#4a5a6f', 0.7);
  }
  for (const [text, x, y, angle] of [
    ['5TH AVE', -110, 0, -0.445],
    ['MADISON AVE', 110, 140, -0.445],
    ['PARK AVE', 310, 280, -0.445],
    ['E 90TH ST', 225, 71, 0.66],
    ['E 84TH ST', -45, 230, 0.66],
    ['CENTRAL PARK', -100, -188, -0.38],
  ]) {
    ctx.save();
    ctx.translate(...project([x, y]));
    ctx.rotate(angle);
    ctx.font = '500 11px -apple-system, sans-serif';
    ctx.fillStyle = '#b7cbd7';
    ctx.textAlign = 'center';
    ctx.fillText(text, 0, 3);
    ctx.restore();
  }
}

export function createMap(container, canvas, markers) {
  const ctx = canvas.getContext('2d');
  const atlas = document.createElement('canvas');
  atlas.width = 3000;
  atlas.height = 2000;
  const atlasCtx = atlas.getContext('2d');
  atlasCtx.setTransform(2, 0, 0, 2, 720, 520);
  drawDistrict(atlasCtx);
  let zoom = 1,
    pan = [0, 0],
    drag,
    route,
    savedOnly = false;
  let width, height, scale;
  function screen(point) {
    const [x, y] = project(point);
    return [width / 2 + (x - 380) * scale + pan[0], height / 2 + (y - 244) * scale + pan[1]];
  }
  function draw() {
    const ratio = Math.min(devicePixelRatio, 2);
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width || !height) return;
    if (
      canvas.width !== Math.round(width * ratio) ||
      canvas.height !== Math.round(height * ratio)
    ) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.max(
      height / 980,
      Math.min(width / 650, Math.max(width / 800, height / 590)) * zoom,
    );
    container.classList.toggle('compact-map', width < 550);
    ctx.fillStyle = '#192b3e';
    ctx.fillRect(0, 0, width, height);
    const limits = [730 * scale - width / 2, 490 * scale - height / 2].map((v) => Math.max(0, v));
    pan = pan.map((v, i) => Math.max(-limits[i], Math.min(limits[i], v)));
    ctx.drawImage(
      atlas,
      width / 2 - 740 * scale + pan[0],
      height / 2 - 504 * scale + pan[1],
      1500 * scale,
      1000 * scale,
    );
    for (const marker of markers) {
      marker.element.hidden =
        Boolean(route && route.id !== marker.id) || Boolean(savedOnly && !marker.saved);
      const [x, y] = screen(marker.coords);
      const half = marker.element.offsetWidth / 2 + 5;
      const offset = x >= 0 && x <= width ? Math.max(half - x, Math.min(width - half - x, 0)) : 0;
      marker.element.style.setProperty('--shift', offset + 'px');
      marker.element.style.left = x + 'px';
      marker.element.style.top = y + 'px';
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (route) {
      const points = routeTo(route.coords, route.alternate);
      ctx.beginPath();
      for (const point of points) ctx.lineTo(...screen(point));
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#051d32';
      ctx.stroke();
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#32cdea';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#5be3ff';
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#dbfcff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    const [x, y] = screen(car);
    if (!route) {
      const start = screen([-410, 140]);
      const trace = ctx.createLinearGradient(...start, x, y);
      trace.addColorStop(0, '#52d7ff00');
      trace.addColorStop(1, '#59dfff');
      ctx.beginPath();
      ctx.moveTo(...start);
      ctx.lineTo(x, y);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = trace;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    halo.addColorStop(0, '#21d8ffc9');
    halo.addColorStop(1, '#0abfff00');
    ctx.fillStyle = halo;
    ctx.fillRect(-45, -45, 90, 90);
    ctx.rotate(route && route.coords[0] < car[0] ? 1.12 - Math.PI : 1.12);
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(11, 12);
    ctx.lineTo(0, 7);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fillStyle = '#50e4ff';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  function reset() {
    zoom = 1;
    pan = [0, 0];
    draw();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, pan };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    pan = [drag.pan[0] + e.clientX - drag.x, drag.pan[1] + e.clientY - drag.y];
    draw();
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  new ResizeObserver(draw).observe(container);
  return {
    reset,
    zoomBy(factor) {
      zoom = Math.min(2.3, Math.max(0.8, zoom * factor));
      draw();
    },
    show(nextRoute, filter) {
      route = nextRoute;
      savedOnly = filter;
      reset();
    },
  };
}
