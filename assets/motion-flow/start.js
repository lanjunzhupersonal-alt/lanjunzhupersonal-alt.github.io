const root = document.querySelector('#motion-lab');
const zh = document.documentElement.lang.startsWith('zh');
const tr = (en, cn) => zh ? cn : en;
if (root) {
  const status = root.querySelector('.mf-status');
  function fallback() {
    root.querySelector('canvas').hidden = true;
    root.querySelector('.mf-point').hidden = true;
    root.querySelector('.mf-controls .mf-hold').hidden = true;
    root.querySelector('.mf-reset').hidden = true;
    root.querySelector('.mf-guide').hidden = true;
    status.textContent = tr('3D is unavailable. The mechanism drawings are below.', '当前设备无法显示 3D，可下滑查看联动原理图。');
    root.querySelector('.mf-caption').hidden = true;
  }
  const start = () => {
    status.textContent = tr('Loading model…','正在载入模型…');
    import('./interaction.js?v=36').then(module=>module.mount(root)).catch(fallback);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries=>{ if(entries.some(e=>e.isIntersecting)){io.disconnect();start();} },{rootMargin:'500px'});
    io.observe(root);
  } else start();
}
