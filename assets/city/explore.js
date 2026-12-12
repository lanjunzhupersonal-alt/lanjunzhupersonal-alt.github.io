import { createMap } from './map.js';

const zh = document.documentElement.lang.startsWith('zh');
const t = (cn, en) => (zh ? cn : en);
const places = [
  {
    id: 'cooper',
    coords: [135, 0],
    name: t('库珀·休伊特设计博物馆', 'Cooper Hewitt'),
    pin: t('库珀·休伊特', 'Cooper Hewitt'),
    kind: t('设计博物馆', 'Design museum'),
    distance: 850,
    times: [5, 7],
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
    coords: [-45, 0],
    name: t('古根海姆博物馆', 'Guggenheim Museum'),
    pin: t('古根海姆', 'Guggenheim'),
    kind: t('现代艺术', 'Modern art'),
    distance: 550,
    times: [4, 6],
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
    coords: [-225, 0],
    name: t('大都会艺术博物馆', 'The Met Fifth Avenue'),
    pin: t('大都会艺术博物馆', 'The Met'),
    kind: t('艺术博物馆', 'Art museum'),
    distance: 700,
    times: [5, 8],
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
    coords: [-45, -158],
    name: t('中央公园水库', 'Central Park Reservoir'),
    pin: t('中央公园水库', 'Reservoir'),
    kind: t('公园与步道', 'Park & trails'),
    distance: 1500,
    times: [8, 11],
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
const icons = {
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
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  explore: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-5-4-6 2-2 6 6-2Z',
  center:
    'M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-6 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  send: 'M3 16V5h18v11H3Zm5 4h8M12 16v4',
  check: 'm4 12 5 5L20 6',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  shrink: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
};
function icon(id) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${id === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
}
function button(action, label, symbol, content = '') {
  return `<button type="button" data-action="${action}" aria-label="${label}" title="${label}">${symbol ? icon(symbol) : ''}${content}</button>`;
}
const asset = (place, detail = false) =>
  new URL(place.id + (detail ? '-detail' : '') + '.webp', import.meta.url).href;
const root = document.querySelector('#city');
const nearby = t('探索', 'Explore'),
  saved = t('收藏', 'Saved');
const full = t('放大原型', 'Expand prototype'),
  exit = t('退出大屏', 'Exit expanded view');
root.innerHTML = `
  <div class="city-map">
    <canvas aria-hidden="true"></canvas>
    <div class="city-pins"></div>
    <div class="city-tabs">${button('explore', nearby, 'explore', nearby)}${button('saved', saved, 'heart', saved)}</div>
    <div class="city-zoom">${button('plus', t('放大地图', 'Zoom in'), 'plus')}${button('minus', t('缩小地图', 'Zoom out'), 'minus')}</div>
    ${button('center', t('地图复位', 'Recenter map'), 'center')}
    ${button('expand', full, 'expand')}
    <div class="city-toast" role="status"></div>
  </div>
  <div class="city-panel"></div>`;
const find = (selector) => root.querySelector(selector);
const panel = find('.city-panel');
const mapArea = find('.city-map');
const toast = find('.city-toast');
let active = places[0],
  view = 'detail',
  filter = false,
  alternate = false;
const storageKey = 'cariad-saved-places';
let favourites = new Set();
try {
  favourites = new Set(JSON.parse(localStorage.getItem(storageKey)));
} catch {}
for (const place of places) {
  const el = document.createElement('button');
  el.type = 'button';
  el.dataset.place = place.id;
  el.setAttribute('aria-label', place.name);
  el.innerHTML = icon(place.id === 'reservoir' ? 'tree' : 'museum') + `<span>${place.pin}</span>`;
  find('.city-pins').append(el);
  place.element = el;
}
const map = createMap(mapArea, find('canvas'), places);
const pool = () => places.filter((p) => !filter || favourites.has(p.id));
const distance = (m) => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m');
const minutes = (m) => m + t(' 分钟', ' min');
const back = button('back', t('返回地点', 'Back to place'), 'back');
const close = button('close', t('收起详情，查看全图', 'Close details and view map'), 'close');
let notification;
function notify(message) {
  toast.textContent = message;
  clearTimeout(notification);
  notification = setTimeout(() => {
    toast.textContent = '';
  }, 1900);
}
function showDetail() {
  const list = pool();
  const label = favourites.has(active.id)
    ? t('取消收藏', 'Remove from saved')
    : t('收藏地点', 'Save place');
  const routes = t('查看路线', 'View routes');
  return `<div class="city-photo">
    <img src="${asset(active)}" alt="${active.name}">
    ${button('play', t('播放地点导览', 'Play place story'), 'play')}
    ${close}${button('heart', label, 'heart')}
  </div>
  <div class="city-content">
    <div class="city-meta">${active.kind} · ${distance(active.distance)}</div>
    <h2>${active.name}</h2><p>${active.story[0]}</p>
    <div class="city-actions">
      ${list.length > 1 ? button('prev', t('上一处', 'Previous place'), 'back') + button('next', t('下一处', 'Next place'), 'next') : ''}
      ${button('routes', routes, 'route', routes)}
    </div>
  </div>`;
}
function routePanel() {
  const send = t('发送到中控', 'Send to centre display');
  const options = active.times
    .map((time, index) => {
      const title = index ? t('少走主路', 'Side streets') : t('最快到达', 'Fastest');
      const length = distance(active.distance + index * 350);
      return `<button data-action="option${index}" aria-pressed="${alternate === Boolean(index)}">
      <span><strong>${minutes(time)}</strong> · ${length}</span>
      <span>${title}</span>${alternate === Boolean(index) ? icon('check') : ''}</button>`;
    })
    .join('');
  return `<div class="city-content"><div class="city-top">${back}<h2>${active.name}</h2></div>
    <div class="city-options">${options}</div>${button('send', send, 'send', send)}</div>`;
}
function received() {
  const more = t('继续探索', 'Keep exploring');
  return `<div class="city-content city-received">${icon('check')}
    <h2>${t('中控已收到路线', 'Route received')}</h2>
    <p>${active.name}<br>${minutes(active.times[+alternate])} · ${distance(active.distance + (alternate ? 350 : 0))}</p>
    <p>${t('等待驾驶员确认后开始导航。', 'Navigation starts once the driver confirms.')}</p>
    ${button('explore', more, null, more)}</div>`;
}
let story;
function playStory() {
  const pause = t('暂停', 'Pause');
  panel.innerHTML = `<div class="city-story"><div class="city-progress"></div>
    <img src="${asset(active)}" alt=""><img src="${asset(active, true)}" alt="">
    ${back}${button('pause', pause, 'pause')}
    <div><h2>${active.name}</h2><p></p></div></div>`;
  const shots = panel.querySelectorAll('img');
  const caption = panel.querySelector('p');
  const progress = find('.city-progress');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame,
    elapsed = 0,
    last,
    paused = false;
  function tick(now) {
    if (last && !document.hidden) elapsed += Math.min(100, now - last);
    last = now;
    const scene = elapsed >= 5000 ? 1 : 0;
    shots[1].style.opacity = scene;
    if (!reduced) shots[scene].style.transform = 'scale(' + (1 + (elapsed % 5000) / 48000) + ')';
    if (caption.textContent !== active.story[scene]) caption.textContent = active.story[scene];
    progress.style.transform = 'scaleX(' + elapsed / 10000 + ')';
    if (elapsed >= 10000) {
      render('detail');
      return;
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  story = {
    stop() {
      cancelAnimationFrame(frame);
    },
    toggle() {
      paused = !paused;
      const control = find('[data-action=pause]');
      control.innerHTML = icon(paused ? 'play' : 'pause');
      control.title = paused ? t('继续播放', 'Resume') : pause;
      control.setAttribute('aria-label', control.title);
      if (paused) cancelAnimationFrame(frame);
      else {
        last = null;
        frame = requestAnimationFrame(tick);
      }
    },
  };
}
function render(next) {
  const keyboard =
    panel.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  story?.stop();
  view = next;
  root.dataset.view = view;
  for (const p of places) {
    p.saved = favourites.has(p.id);
    p.element.setAttribute('aria-pressed', p === active && view !== 'map');
  }
  find('[data-action=explore]').setAttribute('aria-pressed', !filter);
  find('[data-action=saved]').setAttribute('aria-pressed', filter);
  panel.hidden = view === 'map';
  if (view === 'detail') {
    panel.innerHTML = showDetail();
    find('[data-action=heart]').setAttribute('aria-pressed', active.saved);
  } else if (view === 'routes') panel.innerHTML = routePanel();
  else if (view === 'received') panel.innerHTML = received();
  else if (view === 'story') playStory();
  else panel.replaceChildren();
  const routing = view === 'routes' || view === 'received';
  map.show(routing ? { id: active.id, coords: active.coords, alternate } : null, filter);
  if (keyboard) {
    const first =
      panel.querySelector('.city-options [aria-pressed=true]') || panel.querySelector('button');
    (first || active.element).focus({ preventScroll: true });
  }
}
function step(delta) {
  const list = pool();
  active = list[(list.indexOf(active) + delta + list.length) % list.length];
  render('detail');
}
function toggleSize() {
  const expanded = root.classList.toggle('city-large');
  document.body.classList.toggle('city-open', expanded);
  const control = find('[data-action=expand]');
  control.title = expanded ? exit : full;
  control.setAttribute('aria-label', control.title);
  control.innerHTML = icon(expanded ? 'shrink' : 'expand');
  for (const element of document.querySelectorAll(
    'body > header,body > footer,body > .skip,main > :not(#city)',
  ))
    element.inert = expanded;
  control.focus({ preventScroll: true });
}
root.addEventListener('click', (event) => {
  const control = event.target.closest('button');
  if (!control) return;
  if (control.dataset.place) {
    active = places.find((p) => p.id === control.dataset.place);
    render('detail');
    return;
  }
  switch (control.dataset.action) {
    case 'prev':
      step(-1);
      break;
    case 'next':
      step(1);
      break;
    case 'heart':
      if (active.saved) favourites.delete(active.id);
      else favourites.add(active.id);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...favourites]));
      } catch {}
      notify(active.saved ? t('已取消收藏', 'Removed from saved') : t('已收藏', 'Saved'));
      if (filter) {
        const remaining = pool();
        filter = remaining.length > 0;
        active = remaining[0] || active;
        render('detail');
      } else {
        active.saved = favourites.has(active.id);
        control.setAttribute('aria-pressed', active.saved);
        control.title = active.saved
          ? t('取消收藏', 'Remove from saved')
          : t('收藏地点', 'Save place');
        control.setAttribute('aria-label', control.title);
      }
      break;
    case 'explore':
      filter = false;
      render('detail');
      break;
    case 'saved':
      if (!favourites.size) {
        notify(t('点击地点照片上的爱心收藏', 'Tap the heart on a photo to save a place'));
        break;
      }
      filter = true;
      if (!active.saved) active = pool()[0];
      render('detail');
      break;
    case 'routes':
      alternate = false;
      render('routes');
      break;
    case 'option0':
    case 'option1':
      alternate = control.dataset.action === 'option1';
      render('routes');
      break;
    case 'send':
      render('received');
      break;
    case 'play':
      render('story');
      break;
    case 'pause':
      story.toggle();
      break;
    case 'close':
      render('map');
      break;
    case 'back':
      render('detail');
      break;
    case 'center':
      map.reset();
      break;
    case 'plus':
      map.zoomBy(1.2);
      break;
    case 'minus':
      map.zoomBy(1 / 1.2);
      break;
    case 'expand':
      toggleSize();
      break;
  }
});
let touch;
panel.addEventListener('pointerdown', (e) => {
  touch = e;
});
panel.addEventListener('pointerup', (e) => {
  if (!touch || view !== 'detail' || touch.pointerId !== e.pointerId) return;
  const dx = e.clientX - touch.clientX;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(e.clientY - touch.clientY) * 1.6)
    step(dx < 0 ? 1 : -1);
  touch = null;
});
root.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (root.classList.contains('city-large')) toggleSize();
    else render(view === 'detail' ? 'map' : 'detail');
  }
  if (view === 'detail' && ['ArrowLeft', 'ArrowRight'].includes(e.key))
    step(e.key === 'ArrowRight' ? 1 : -1);
});
render('detail');
root.hidden = false;
document.querySelector('.casecover').hidden = true;
