import { createDrive, metresPerUnit } from './route.js?v=mile4';
import { createStreet } from './street.js?v=id4a';
import { createMap } from './map.js?v=id4a';

const zh = document.documentElement.lang.startsWith('zh');
const t = (cn, en) => (zh ? cn : en);
const places = [
  {
    id: 'cooper',
    x: 45,
    y: 42,
    height: 23,
    side: 26,
    name: t('库珀·休伊特设计博物馆', 'Cooper Hewitt'),
    pin: t('库珀·休伊特', 'Cooper Hewitt'),
    story: [
      t(
        '第五大道边的卡内基旧宅，如今是一座设计博物馆。',
        'A design museum inside the former Carnegie mansion on Fifth Avenue.',
      ),
      t(
        '走近楼梯模型，看看工匠如何用木头做出一道旋转的弧线。',
        'Look closer at the staircase models. Each spiral is a study in woodworking.',
      ),
    ],
  },
  {
    id: 'guggenheim',
    x: 225,
    y: 38,
    height: 27,
    side: 26,
    name: t('古根海姆博物馆', 'Guggenheim Museum'),
    pin: t('古根海姆', 'Guggenheim'),
    story: [
      t(
        '沿着第五大道，一圈圈白色曲线从街角向上展开。',
        'A white spiral rises above the corner of Fifth Avenue.',
      ),
      t(
        '走进中庭，沿着坡道向上，展厅也随之盘旋。',
        'Inside the rotunda, a single ramp carries you through the galleries.',
      ),
    ],
  },
  {
    id: 'met',
    x: 425,
    y: -55,
    height: 28,
    side: -28,
    name: t('大都会艺术博物馆', 'The Met Fifth Avenue'),
    pin: t('大都会博物馆', 'The Met'),
    story: [
      t(
        '中央公园东侧，一排石柱撑起大都会艺术博物馆的正门。',
        'A row of stone columns marks the entrance on the east side of Central Park.',
      ),
      t(
        '穿过埃及艺术展厅，丹铎神庙就坐落在玻璃幕墙前。',
        'Beyond the Egyptian galleries, the Temple of Dendur stands beside a wall of glass.',
      ),
    ],
  },
  {
    id: 'reservoir',
    x: 139,
    y: -138,
    height: 0,
    side: -32,
    name: t('中央公园水库', 'Central Park Reservoir'),
    pin: t('中央公园水库', 'Reservoir'),
    story: [
      t(
        '离开第五大道的街区，走到水边，曼哈顿的天际线在眼前展开。',
        'Step away from Fifth Avenue for a view across the water to the Manhattan skyline.',
      ),
      t(
        '沿环湖步道慢慢走，隔岸的楼群会随着脚步改变轮廓。',
        'Follow the waterside path and watch the skyline shift with each turn.',
      ),
    ],
  },
];
// Video order follows the car's progression down Fifth Avenue.
places.sort((a, b) => a.x - b.x);
const icons = {
  wifi: 'M2 8a16 16 0 0 1 20 0M5.5 11.5a10.5 10.5 0 0 1 13 0M9 15a5 5 0 0 1 6 0M12 18.5v.1',
  bluetooth: 'm6 6 12 12-6 4V2l6 4L6 18',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
  film: 'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM10 9l5 3-5 3Z',
  flag: 'M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0',
  car: 'M3 16V10L6 4h12l3 6v6M3 16h18M3 10h18M6 13h2m8 0h2M4 16v3h2v-3m12 0v3h2v-3',

  heart:
    'M20.8 5.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z',
  museum: 'M2 9 12 3l10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  tree: 'M12 2 5 12h3l-5 6h18l-5-6h3L12 2Zm0 16v4',
  play: 'M7 4 20 12 7 20Z',
  pause: 'M8 5v14m8-14v14',
  back: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  close: 'M6 6l12 12M18 6 6 18',
  route: 'M21 3 3 11l8 2 2 8Z',
  restart: 'M3 4v6h6m-5-1a9 9 0 1 1 0 7',
  straight: 'M12 21V3m-7 7 7-7 7 7',
  turn: 'M17 21V11a4 4 0 0 0-4-4H3m5-5L3 7l5 5',
  check: 'm4 12 5 5L20 6',
};
function icon(id) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${id === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
}
function button(action, label, symbol, content = '') {
  return `<button type="button" data-action="${action}" aria-label="${label}" title="${label}">${symbol ? icon(symbol) : ''}${content}</button>`;
}
const root = document.querySelector('#city');
const savedLabel = t('周末待打卡', 'Weekend list');
const driverLabel = t('中控屏', 'Centre display'),
  passengerLabel = t('副驾屏', 'Passenger display');
const stacked = matchMedia('(max-width:580px)');
const mobile = matchMedia('(max-width: 830px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tabs =
  button('both', t('双屏联动', 'Cockpit'), null, t('双屏联动', 'Cockpit')) +
  button('driver', driverLabel, null, driverLabel) +
  button('passenger', passengerLabel, null, passengerLabel);

const statusIcons = '<div class="drive-status">' + icon('wifi') + icon('bluetooth') + '</div>';
const mapLabel = t('切换到 2D 地图', 'Switch to 2D map');
const streetLabel = t('切换到 3D 跟车视角', 'Switch to 3D drive');
const routeLabel = t('查看当前行程', 'Trip details');
const exploreLabel = t('沿途探索', 'Explore nearby');
const toggleFilm = t('收起短片', 'Hide video');
root.innerHTML = `
 <div class="drive-scene">
 <div class="drive-cabin"><span class="drive-speed" aria-hidden="true">24</span>
   <div class="drive-screen drive-driver" role="group" aria-label="${driverLabel}">
    <nav class="drive-rail" aria-label="${driverLabel}">
      ${statusIcons}
      ${button('perspective', mapLabel, null, '2D')}
      ${button('navigation', t('回到导航', 'Show navigation'), 'route')}
      ${button('trip', routeLabel, 'flag')}
      <span>21°</span>
    </nav>
    <canvas aria-hidden="true"></canvas>
    <div class="drive-turn"></div>
    <div class="drive-destination"></div>
    <div class="drive-trip" hidden></div>
    <div class="drive-request" hidden role="group">
      <small>${t('副驾请求更改目的地', 'Passenger requests a new destination')}</small>
      <strong></strong>
      <div>${button('decline', t('保持原路线', 'Keep route'), null, t('保持原路线', 'Keep route'))}
      ${button('accept', t('切换目的地', 'Change destination'), null, t('切换目的地', 'Change destination'))}</div>
    </div>
   </div>
   <div class="drive-screen drive-passenger" role="group" aria-label="${passengerLabel}">
    <div class="drive-district">
     <canvas aria-hidden="true"></canvas>
     ${places.map((place, i) => button('pin-' + i, place.name, place.id === 'reservoir' ? 'tree' : 'museum', '<span>' + place.pin + '</span>')).join('')}

     <div class="drive-step">${button('prev', t('上一个地点', 'Previous place'), 'back')}<span></span>${button('next', t('下一个地点', 'Next place'), 'next')}</div>
     <div class="drive-list" hidden><div><strong>${savedLabel}</strong>${button('close', t('关闭收藏', 'Close list'), 'close')}</div><div class="drive-items"></div></div>
    </div>
    <div class="drive-film">
     <video muted playsinline loop preload="metadata"></video>

     ${button('video', t('暂停短片', 'Pause video'), 'pause')}
     <div class="drive-info">
     <strong></strong><span></span>
     <div class="drive-actions">${button('save', t('收藏', 'Save'), 'heart')}${button('go', t('直接前往', 'Go now'), 'route', '<span></span>')}</div>
     </div>
    </div>
    <nav class="drive-rail" aria-label="${passengerLabel}">
      ${statusIcons}
      ${button('toggle-film', toggleFilm, 'film')}
      ${button('explore', exploreLabel, 'compass')}
      ${button('list', savedLabel, 'heart')}
      <span>21°</span>
    </nav>
    <div class="drive-message"></div>
   </div>
 </div></div>
 <div class="drive-tools">
  <div class="drive-tabs">${tabs}</div>
  <div>${button('play', t('暂停行驶', 'Pause drive'), 'pause')}${button('restart', t('重新演示', 'Restart drive'), 'restart')}</div>
 </div>
 <div class="drive-focus"></div>
 <div class="drive-live" role="status"></div>`;

const find = (s) => root.querySelector(s);
const btn = (name) => find('[data-action="' + name + '"]');
const driver = find('.drive-driver'),
  passenger = find('.drive-passenger');
const cabin = find('.drive-cabin'),
  focus = find('.drive-focus');
const film = find('video'),
  request = find('.drive-request'),
  list = find('.drive-list');
const driverMap = createMap(driver.querySelector('canvas'), false);
const drive = createDrive();
const streetScene = createStreet(
  driver.querySelector('canvas'),
  passenger.querySelector('canvas'),
  draw,
);
let perspective = !!streetScene;
btn('perspective').hidden = !streetScene;
const trip = find('.drive-trip');
function changeView() {
  driver.dataset.mode = perspective ? '3d' : '2d';
  btn('perspective').textContent = perspective ? '2D' : '3D';
  nameButton(btn('perspective'), perspective ? mapLabel : streetLabel);
  trip.hidden = true;
  draw();
}
function showVideo(show) {
  passenger.classList.toggle('map-only', !show);
  nameButton(btn('toggle-film'), show ? toggleFilm : t('展开短片', 'Show video'));
  btn('toggle-film').setAttribute('aria-pressed', show);
  draw();
  syncFilm();
}
const passengerMap = !streetScene && createMap(passenger.querySelector('canvas'), true);
const pins = places.map((p, i) => btn('pin-' + i));
const saved = new Set();
const key = 'cariad-saved-places';
try {
  for (const id of JSON.parse(localStorage.getItem(key) || '[]'))
    if (places.some((p) => p.id === id)) saved.add(id);
} catch {}
let showing = 'both',
  active,
  pending = null,
  destination = null;
let playing = !reduced.matches,
  videoPlaying = playing,
  visible = false,
  manualUntil = 0;
let noticeTimer,
  lastFrame = 0,
  frameId = 0,
  arrived = false;
const asset = (place, ext) => new URL(place.id + ext, import.meta.url).href;
function nameButton(b, label) {
  b.title = label;
  b.setAttribute('aria-label', label);
}
function say(message) {
  find('.drive-live').textContent = message;
  const el = find('.drive-message');
  el.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (el.textContent = ''), 2600);
}

// On narrow screens, keep a live overview above the full-size controls.
const preview = document.createElement('div');
preview.className = 'drive-preview';
preview.setAttribute('aria-hidden', 'true');
preview.innerHTML =
  '<canvas width="674" height="386"></canvas><canvas width="690" height="386"></canvas><canvas width="300" height="386"></canvas>';
const [miniNav, miniMap, miniFilm] = Array.from(preview.children, (c) => c.getContext('2d'));
function overview() {
  if (!mobile.matches) return;
  miniNav.drawImage(driver.querySelector('canvas'), 0, 0, 674, 386);
  miniNav.fillStyle = '#101620';
  miniNav.fillRect(0, 0, 70, 386);
  miniNav.fillStyle = 'white';
  miniNav.font = '600 25px system-ui';
  miniNav.fillText(perspective ? '2D' : '3D', 14, 119);
  miniNav.fillStyle = '#52dcff';
  miniNav.fillRect(19, 175, 32, 32);

  miniMap.drawImage(passenger.querySelector('canvas'), 0, 0, 690, 386);
  miniFilm.fillStyle = '#101620';
  miniFilm.fillRect(0, 0, 300, 386);
  if (film.readyState >= 2) miniFilm.drawImage(film, 0, 0, 239, 386);
  miniFilm.fillStyle = '#52dcff';
  miniFilm.fillRect(252, 175, 32, 32);
  miniNav.fillStyle = '#112233ed';
  miniNav.beginPath();
  miniNav.roundRect(90, 23, pending ? 550 : 237, 69, 15);
  miniNav.fill();
  miniNav.fillStyle = 'white';
  miniNav.font = '600 29px system-ui';
  miniNav.fillText(
    pending ? t('副驾请求更改目的地', 'New destination request') : drive.pose.road,
    108,
    66,
  );
  pins.forEach((pin, i) => {
    miniMap.fillStyle = active === places[i] ? '#f44a82' : '#fff';
    miniMap.beginPath();
    miniMap.arc(parseFloat(pin.style.left) * 6.9, parseFloat(pin.style.top) * 3.86, 17, 0, 7);
    miniMap.fill();
  });
}
function view(mode) {
  showing = mobile.matches && mode === 'both' ? 'passenger' : mode;
  root.dataset.view = showing;
  for (const option of ['both', 'driver', 'passenger'])
    btn(option).setAttribute('aria-pressed', option === showing);
  if (mobile.matches) {
    if (driver.parentNode !== focus) {
      focus.append(driver, passenger);
      cabin.append(preview);
    }
  } else if (driver.parentNode !== cabin) {
    preview.remove();
    cabin.append(driver, passenger);
  }
  overview();
  syncFilm();
}
stacked.addEventListener('change', () => draw());
mobile.addEventListener('change', () => view('both'));
function syncFilm() {
  if (visible && videoPlaying && !document.hidden && !passenger.classList.contains('map-only')) {
    film.play().catch((e) => {
      if (e.name === 'NotAllowedError') {
        videoPlaying = false;
        syncFilm();
      }
    });
  } else film.pause();
  const label = videoPlaying ? t('暂停短片', 'Pause video') : t('播放短片', 'Play video');
  nameButton(btn('video'), label);
  btn('video').innerHTML = icon(videoPlaying ? 'pause' : 'play');
}
function caption() {
  const half = film.currentTime >= 5 ? 1 : 0;
  find('.drive-info>span').textContent = active.story[half];
  btn('video').style.setProperty('--progress', (film.currentTime / 10) * 360 + 'deg');
  overview();
}
film.addEventListener('timeupdate', caption);
function updateActions() {
  const heart = saved.has(active.id);
  btn('save').setAttribute('aria-pressed', heart);
  nameButton(btn('save'), heart ? t('取消收藏', 'Unsave') : t('收藏', 'Save'));
  btn('list').classList.toggle('has-saves', !!saved.size);
  const label = pending
    ? t('等待确认', 'Pending')
    : active === destination
      ? arrived
        ? t('已到达', 'Arrived')
        : t('导航中', 'En route')
      : t('直接前往', 'Go now');
  btn('go').querySelector('span').textContent = label;
  nameButton(btn('go'), label);
  btn('go').disabled = !!pending || active === destination;
}
const panel = find('.drive-film');
let focusPlace = places[0],
  panFrame;
function follow(place) {
  cancelAnimationFrame(panFrame);
  const from = focusPlace,
    start = performance.now();
  function pan(now) {
    const u = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 480));
    const interpolate = (key) => from[key] + (place[key] - from[key]) * u * u * (3 - 2 * u);
    focusPlace = { x: interpolate('x'), y: interpolate('y'), height: interpolate('height') };
    draw();
    if (u < 1) panFrame = requestAnimationFrame(pan);
  }
  pan(start);
}
function slide(direction) {
  if (reduced.matches) return;
  const opts = { duration: 330, easing: 'cubic-bezier(.22,.68,.2,1)' };
  for (const element of [film, find('.drive-info')]) {
    element.getAnimations().forEach((a) => a.cancel());
    element.animate(
      [
        { transform: 'translateY(' + direction * 55 + '%)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      opts,
    );
  }
}
function choose(place, manual = false, direction = 1) {
  list.hidden = true;
  updatePlay();
  if (manual) {
    if (passenger.classList.contains('map-only')) showVideo(true);
    manualUntil = performance.now() + 11000;
    find('.drive-message').textContent = '';
  }
  if (place !== active) {
    if (active) slide(direction);
    active = place;
    follow(place);
    pins.forEach((pin, i) => pin.setAttribute('aria-pressed', places[i] === place));
    find('.drive-step span').textContent = places.indexOf(place) + 1 + ' / 4';
    find('.drive-info strong').textContent = place.name;
    film.poster = asset(place, '.webp');
    film.src = asset(place, '.mp4');
    film.muted = true;
    film.setAttribute('aria-label', place.name);
    caption();
    syncFilm();
  }
  updateActions();
}
function openList() {
  find('.drive-message').textContent = '';
  list.hidden = false;
  updatePlay();
  find('.drive-items').innerHTML =
    places
      .map((p, i) =>
        saved.has(p.id)
          ? button(
              'open-' + i,
              p.name,
              null,
              '<img alt="" src="' + asset(p, '.webp') + '">' + p.name + icon('next'),
            )
          : '',
      )
      .join('') ||
    '<p>' +
      t(
        '点短片下方的爱心，把想去的地方留到周末。',
        'Tap the heart under a video to save a place for the weekend.',
      ) +
      '</p>';
}
function draw() {
  const full = passenger.classList.contains('map-only');
  const width = stacked.matches ? 690 : 932;
  if (!perspective) driverMap(drive);
  const point = streetScene
    ? streetScene(drive, perspective, focusPlace, width, full)
    : passengerMap(drive, focusPlace.x, width, full);
  const edge = full || stacked.matches ? width : 632;
  const selected = places.indexOf(active);
  const [cx, cy] = point(drive.pose.x, drive.pose.y, 0);
  const inset = stacked.matches ? 101 : 92;
  const reserved = [
    [cx, cy - 10, 46, 38],
    [edge / 2, 342, 95, 33],
  ];
  // Reserve clear space for the car, the landmark callout and the film scrubber.
  // A place beyond the viewport becomes a directional shortcut at the edge.
  const order = places
    .map((p, i) => {
      const [x, y] = point(p.x, p.y, p.height);
      return { i, x, y: y - (streetScene ? 49 : 63) };
    })
    .sort(
      (a, b) =>
        Number(b.i === selected) - Number(a.i === selected) ||
        Number(b.y > 35 && b.y < 315) - Number(a.y > 35 && a.y < 315),
    );
  for (const { i, x, y } of order) {
    const pin = pins[i],
      current = selected === i;
    const half = current ? inset : inset - 12;
    const fits = (u, v) =>
      !reserved.some(([rx, ry, w, h]) => Math.abs(rx - u) < half + w && Math.abs(ry - v) < h + 32);
    const left = Math.min(edge - inset, Math.max(inset, x));
    const top = Math.max(41, Math.min(298, y));
    let location = [left, top];
    let clipped = !current && (y < 25 || y > 315 || x < 47 || x > edge - 47 || !fits(left, top));
    if (current && !fits(left, top)) {
      const options = [
        [left, top - 76],
        [left, top + 76],
        [left + 155, top],
        [left - 155, top],
      ];
      location = options.find(
        ([u, v]) => u > half && u < edge - half && v >= 38 && v <= 303 && fits(u, v),
      ) || [left, 42];
    }
    if (clipped) {
      const options = [];
      for (const u of [edge - inset, inset, edge / 2])
        for (const v of [36, 347, 109, 274, 184]) if (fits(u, v)) options.push([u, v]);
      const cost = ([u, v]) => Math.hypot(x - u, y - v);
      location = options.sort((u, v) => cost(u) - cost(v))[0] || [inset, 37];
      pin.style.setProperty('--bearing', Math.atan2(y - location[1], x - location[0]) + 'rad');
    }
    reserved.push([...location, half, current ? 31 : 27]);
    pin.classList.toggle('edge', clipped);
    pin.style.left = (location[0] * 100) / width + '%';
    pin.style.top = location[1] / 3.86 + '%';
  }
  overview();
}
function directions() {
  const { pose, steps, remaining } = drive;
  const turn = steps.find((s) => s.turn);
  const distance = (m) =>
    m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.max(1, Math.ceil(m / 5) * 5) + ' m';
  const metres = destination ? remaining * metresPerUnit : 4600 - (pose.x + 40) * metresPerUnit;
  const minutes = Math.ceil(metres / 310);
  const dest = destination?.name || t('纽约中央车站', 'Grand Central Terminal');
  const info = arrived
    ? t('已到达目的地', 'Destination reached')
    : minutes + t(' 分钟', ' min') + ' · ' + distance(metres);
  const action = arrived
    ? t('已到达', 'Arrived')
    : turn
      ? steps[0].turn
        ? t('左转', 'Turn left')
        : distance(steps[0].length * metresPerUnit)
      : destination
        ? distance(metres)
        : t('直行', 'Continue');
  const street = turn?.onto || pose.road;
  const html =
    icon(arrived ? 'check' : turn ? 'turn' : 'straight') +
    '<div><b>' +
    action +
    '</b><span>' +
    street +
    '</span></div>';
  const guide = find('.drive-turn');
  if (guide.innerHTML !== html) guide.innerHTML = html;
  const label = find('.drive-destination');
  const eta = arrived ? '' : '<b>' + minutes + t(' 分钟', ' min') + '</b> · ' + distance(metres);
  const summary = (eta ? '<span>' + eta + '</span>' : '') + '<strong>' + dest + '</strong>';
  if (label.innerHTML !== summary) label.innerHTML = summary;
  if (trip.hidden) return;
  const details =
    '<small>' +
    t('当前行程', 'Current trip') +
    '</small><strong>' +
    dest +
    '</strong><span>' +
    pose.road +
    ' · ' +
    info +
    '</span>';
  if (trip.innerHTML !== details) trip.innerHTML = details;
}
function updatePlay() {
  root.classList.toggle('driving', playing && !pending && list.hidden);

  btn('play').hidden = arrived;
  btn('play').innerHTML = icon(playing ? 'pause' : 'play');
  nameButton(btn('play'), playing ? t('暂停行驶', 'Pause drive') : t('继续行驶', 'Resume drive'));
}
function respond(accept) {
  if (accept) {
    manualUntil = 0;
    destination = pending;
    drive.plan(destination);
    arrived = drive.arrived;
    choose(destination);
    playing = !arrived && !reduced.matches;
  }
  pending = null;
  request.hidden = true;
  updateActions();
  directions();
  draw();
  updatePlay();
  say(
    accept
      ? t('中控已切换目的地', 'Destination changed')
      : t('已保留原路线', 'Original route kept'),
  );
  if (showing === 'driver') btn('passenger').focus({ preventScroll: true });
  else btn('save').focus({ preventScroll: true });
  schedule();
}
function restart() {
  pending = destination = null;
  drive.reset();
  velocity = 11;
  find('.drive-speed').textContent = '24';
  perspective = !!streetScene;
  changeView();
  showVideo(true);

  manualUntil = 0;
  arrived = false;
  request.hidden = true;
  playing = videoPlaying = true;
  find('.drive-message').textContent = '';
  choose(places[0]);
  film.currentTime = 0;
  view('both');
  draw();
  directions();
  updatePlay();
  schedule();
}
function step(by) {
  choose(places[(places.indexOf(active) + by + places.length) % places.length], true, by);
}
root.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const action = b.dataset.action;
  if (/^(open|pin)-/.test(action)) {
    const selected = places[Number(action.split('-')[1])];
    choose(selected, true);
    if (action.startsWith('open')) btn('list').focus({ preventScroll: true });
    return;
  }
  switch (action) {
    case 'both':
    case 'driver':
    case 'passenger':
      view(action);
      break;
    case 'perspective':
      perspective = !perspective;
      changeView();
      break;
    case 'navigation':
      if (!trip.hidden) trip.hidden = true;
      else if (!pending && streetScene) {
        perspective = !perspective;
        changeView();
      }
      break;
    case 'trip':
      if (!pending) {
        trip.hidden = !trip.hidden;
        directions();
      }
      break;
    case 'explore':
      choose(nearby(drive.pose.x), true);
      manualUntil = 0;
      break;
    case 'toggle-film':
      list.hidden = true;
      updatePlay();
      showVideo(passenger.classList.contains('map-only'));
      break;
    case 'save':
      if (saved.has(active.id)) {
        saved.delete(active.id);
        say(t('已取消收藏', 'Removed from list'));
      } else {
        saved.add(active.id);
        say(t('已加入周末待打卡', 'Saved for the weekend'));
      }
      try {
        localStorage.setItem(key, JSON.stringify([...saved]));
      } catch {}
      manualUntil = performance.now() + 10000;
      updateActions();
      break;
    case 'list':
      if (!list.hidden) {
        list.hidden = true;
        updatePlay();
        break;
      }
      openList();
      btn('close').focus({ preventScroll: true });
      break;
    case 'close':
      list.hidden = true;
      updatePlay();
      btn('list').focus({ preventScroll: true });
      break;
    case 'next':
    case 'prev':
      step(action === 'next' ? 1 : -1);
      break;
    case 'video':
      videoPlaying = !videoPlaying;
      manualUntil = performance.now() + 12000;
      syncFilm();
      break;
    case 'play':
      playing = !playing;
      updatePlay();
      schedule();
      break;
    case 'restart':
      restart();
      break;
    case 'go':
      trip.hidden = true;
      pending = active;
      list.hidden = true;
      updatePlay();
      request.querySelector('strong').textContent = pending.name;
      request.hidden = false;
      if (showing !== 'both') view('driver');
      updateActions();
      overview();
      say(t('已发送至中控，请主驾确认', 'Sent to the centre display'));
      btn('decline').focus({ preventScroll: true });
      break;
    case 'decline':
    case 'accept':
      respond(action === 'accept');
      break;
  }
});
preview.addEventListener('click', (e) => {
  view(e.target === miniNav.canvas ? 'driver' : 'passenger');
});
root.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!trip.hidden) trip.hidden = true;
    else if (!list.hidden) {
      list.hidden = true;
      updatePlay();
      btn('list').focus();
    } else if (pending) respond(false);
    else view('both');
  }
  if (
    passenger.contains(e.target) &&
    list.hidden &&
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
  ) {
    e.preventDefault();
    step(['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1);
  }
});
// Gesture ownership stays inside the film. The rest of the page scrolls normally.
let gesture = null,
  wheelTotal = 0,
  wheelAt = 0,
  wheelLocked = false;
panel.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  gesture = { id: e.pointerId, y: e.clientY, x: e.clientX };
  (e.target.closest('button') || panel).setPointerCapture(e.pointerId);
});
panel.addEventListener('pointerup', (e) => {
  if (!gesture || e.pointerId !== gesture.id) return;
  const dy = e.clientY - gesture.y,
    dx = e.clientX - gesture.x;
  gesture = null;
  if (Math.abs(dy) > Math.max(24, Math.abs(dx))) {
    // A swipe can begin on a control. Consume the synthetic click so it cannot
    // send a destination or change a bookmark.
    const stopClick = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    panel.addEventListener('click', stopClick, { capture: true, once: true });
    setTimeout(() => panel.removeEventListener('click', stopClick, true), 100);
    step(dy < 0 ? 1 : -1);
  }
});
panel.addEventListener('lostpointercapture', () => (gesture = null));
panel.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelAt > 180) {
      wheelTotal = 0;
      wheelLocked = false;
    }
    wheelAt = now;
    if (wheelLocked) return;
    wheelTotal += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if (Math.abs(wheelTotal) > 22) {
      step(Math.sign(wheelTotal));
      wheelLocked = true;
    }
  },
  { passive: false },
);
function nearby(x) {
  return places.find((place, i) => x < [78, 186, 307, Infinity][i]);
}

// Ease into corners and brake on the final approach. A route change
// preserves the current speed as well as the position and heading.
let velocity = 11;
function frame(now) {
  frameId = 0;
  if (!playing || !visible || document.hidden) return;
  if (now - lastFrame >= 32) {
    const dt = Math.min(0.09, (now - lastFrame) / 1000);
    lastFrame = now;
    if (!pending && list.hidden) {
      const before = drive.pose.x;
      const [current, next] = drive.steps;
      const bendLimit = current?.turn ? 15 : next?.turn ? Math.sqrt(225 + 42 * current.length) : 32;
      const stopLimit = Math.sqrt(46 * drive.remaining);
      const speed = destination ? Math.min(32, bendLimit, stopLimit) : 11;
      velocity = Math.min(speed, velocity + dt * 21);
      drive.advance(dt * velocity);
      if (drive.arrived) velocity = 0;
      const speedText = String(
        Math.round(velocity <= 11 ? (velocity * 24) / 11 : 24 + (velocity - 11) * 0.7),
      );
      const dial = find('.drive-speed');
      if (dial.textContent !== speedText) dial.textContent = speedText;
      if (drive.arrived) {
        arrived = true;
        playing = false;
        updatePlay();
        updateActions();
      }
      if (now >= manualUntil && !gesture && videoPlaying && drive.pose.y === 0) {
        const place = nearby(drive.pose.x);
        if (active !== place && (!destination || nearby(before) !== place || arrived))
          choose(place);
      }
      draw();
      directions();
    }
  }
  schedule();
}
function schedule() {
  if (visible && !document.hidden && playing && !frameId) frameId = requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
  syncFilm();
  schedule();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncFilm();
  schedule();
}).observe(root);
choose(places[0]);
changeView();
showVideo(true);
view('both');
updatePlay();
directions();
draw();
root.hidden = false;
document.querySelector('.casecover').hidden = true;
