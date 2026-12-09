const root = document.querySelector('[data-lab]');
if (root) {
  const start = () => import('./studio.js?v=35').then(module => module.init(root)).catch(() => {
    root.querySelector('.bl-stage').setAttribute('aria-busy', 'false');
    root.querySelector('.bl-message').textContent = document.documentElement.lang.startsWith('zh')
      ? '当前无法载入 3D 模型。下方有成品照片和操作影片。'
      : '3D could not load. The finished objects and filmed demonstrations are below.';
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); start(); }
    }, {rootMargin:'500px'});
    observer.observe(root);
  } else { start(); }
}
