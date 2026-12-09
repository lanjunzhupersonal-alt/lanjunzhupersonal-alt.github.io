const lang=document.documentElement.lang==='en'?'en':'zh';
const pageURL = new URL(location.href);
const requestedLanguage = pageURL.searchParams.get('lang');
let targetLanguage = lang;
if (requestedLanguage === 'en' || requestedLanguage === 'zh') {
  targetLanguage = requestedLanguage;
  try { localStorage.setItem('lanjun-language', requestedLanguage); } catch {}
} else if (!pageURL.searchParams.has('lang') && pageURL.pathname === '/') {
  try { targetLanguage = localStorage.getItem('lanjun-language') || lang; } catch {}
}

if (targetLanguage !== lang && (targetLanguage === 'zh' || targetLanguage === 'en')) {
  const alternate = document.querySelector('a.lang');
  if (alternate) {
    const destination = new URL(alternate.href);
    destination.search = pageURL.search;
    destination.hash = pageURL.hash;
    location.replace(destination.href);
  }
}
// Keep translated links usable with the keyboard and "open in new tab".
const languageLinks = document.querySelectorAll('.lang');
function updateLanguageLinks() {
  for (const link of languageLinks) link.hash = location.hash;
}
addEventListener('hashchange', updateLanguageLinks);
addEventListener('pageshow', updateLanguageLinks);
updateLanguageLinks();
document.querySelectorAll('[data-copy]').forEach(button=>{
 button.addEventListener('click',async()=>{
 const status=button.parentElement.querySelector('.copy-status');
 try {await navigator.clipboard.writeText(button.dataset.copy);status.textContent=lang==='en'?'Copied':'已复制';}
 catch {status.textContent=lang==='en'?'Select the address to copy it':'请选中邮箱地址复制';}
 });
});
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 for(const a of document.querySelectorAll('.has-parallax')){
  a.addEventListener('pointermove',e=>{const r=a.getBoundingClientRect();a.style.setProperty('--dx',((e.clientX-r.left)/r.width-.5)*9+'px');a.style.setProperty('--dy',((e.clientY-r.top)/r.height-.5)*9+'px')});
  a.addEventListener('pointerleave',()=>{a.style.setProperty('--dx','0px');a.style.setProperty('--dy','0px')});
 }
}
const root = document.documentElement;
const scroller = document.scrollingElement || root;
const former = document.querySelector('.former');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let frame = 0;
let crossed = false;

function updateReadingPosition() {
  frame = 0;
  const height = root.clientHeight;
  const maxScroll = Math.max(0, scroller.scrollHeight - height);
  const progress = maxScroll ? Math.min(1, Math.max(0, scroller.scrollTop / maxScroll)) : 0;
  const revealInset = height < 700 ? 25 : 100;
  const shouldCross = former && !crossed &&
    (reduceMotion.matches || former.getBoundingClientRect().top <= height - revealInset);

  root.style.setProperty('--read-progress', progress.toFixed(5));
  root.classList.toggle('has-read-progress', maxScroll > 0);
  if (shouldCross) {
    crossed = true;
    root.style.setProperty('--crossed', '1');
  }
}

function queueReadingPosition() {
  if (!frame) frame = requestAnimationFrame(updateReadingPosition);
}

if (former) root.classList.add('scroll-enhanced');
addEventListener('scroll', queueReadingPosition, {passive: true});
addEventListener('resize', queueReadingPosition);
addEventListener('pageshow', queueReadingPosition);
addEventListener('load', queueReadingPosition);
reduceMotion.addEventListener('change', queueReadingPosition);
if (window.ResizeObserver) new ResizeObserver(queueReadingPosition).observe(document.body);
updateReadingPosition();

const revealItems = document.querySelectorAll('[data-reveal]');
if (revealItems.length && window.IntersectionObserver && !reduceMotion.matches) {
  const waiting = new Set();
  let observer;
  let lastScroll = scroller.scrollTop;
  let skipUntil = 0;

  function reveal(item, animate = false) {
    if (!waiting.delete(item)) return;
    observer.unobserve(item);
    if (!animate) item.classList.remove('read-reveal');
    item.classList.remove('is-waiting');
    if (animate) item.classList.add('is-revealed');
  }

  function showAll() {
    for (const item of waiting) reveal(item);
  }

  function showViewport() {
    const height = root.clientHeight;
    for (const item of waiting) {
      const bounds = item.getBoundingClientRect();
      if (bounds.top < height && bounds.bottom > 0) reveal(item);
    }
  }

  function skipNavigationAnimation() {
    skipUntil = performance.now() + 1000;
    showViewport();
  }

  function prepareReveals() {
    if (observer || reduceMotion.matches) return;
    const height = root.clientHeight;
    const inset = height < 700 ? 25 : 100;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) reveal(entry.target, performance.now() >= skipUntil);
      }
    }, {rootMargin: `0px 0px -${inset}px 0px`});

    let visibleTo = height;
    if (location.hash) {
      let id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch {}
      const target = document.getElementById(id);
      if (target) visibleTo = Math.max(height, target.getBoundingClientRect().top + height);
    }
    for (const item of revealItems) {
      if (item.getBoundingClientRect().top <= visibleTo) continue;
      waiting.add(item);
      item.classList.add('read-reveal', 'is-waiting');
      observer.observe(item);
    }
  }

  document.addEventListener('focusin', event => {
    for (const item of waiting) {
      if (item.contains(event.target)) reveal(item);
    }
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') showAll();
    if (['Home', 'End', 'PageDown', 'PageUp'].includes(event.key)) skipNavigationAnimation();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && link.hash && link.pathname === location.pathname) skipNavigationAnimation();
  });
  addEventListener('hashchange', skipNavigationAnimation);
  addEventListener('scroll', () => {
    const top = scroller.scrollTop;
    if (Math.abs(top - lastScroll) > root.clientHeight * .75) skipNavigationAnimation();
    else if (top > 0 && scroller.scrollHeight - root.clientHeight - top < 1) showViewport();
    lastScroll = top;
  }, {passive: true});
  addEventListener('pageshow', event => {
    if (event.persisted) skipNavigationAnimation();
    requestAnimationFrame(prepareReveals);
  });
  addEventListener('beforeprint', showAll);
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) showAll();
  });
  if (document.readyState === 'complete') requestAnimationFrame(prepareReveals);
}

for(const group of document.querySelectorAll('.index-grid')){
 const preview=group.querySelector('.index-preview');
 if(!preview)continue;
 const image=preview.querySelector('img'), name=preview.querySelector('.preview-name'), count=preview.querySelector('.preview-count');
 function show(item){if(image.getAttribute('src')===item.dataset.image)return;image.src=item.dataset.image;name.textContent=item.dataset.project;count.textContent=item.dataset.order+' / '+String(document.querySelectorAll('.index-item').length).padStart(2,'0');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate([{opacity:.45,transform:'scale(1.018)'},{opacity:1,transform:'scale(1)'}],{duration:220,easing:'ease-out'})}
 for(const item of group.querySelectorAll('.index-item')){item.addEventListener('pointerenter',()=>show(item));item.addEventListener('focus',()=>show(item))}
}
