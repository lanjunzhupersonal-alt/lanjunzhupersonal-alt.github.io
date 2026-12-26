(() => {
  const phone = document.querySelector('#aw-phone');
  const stage = document.querySelector('#prototype');
  const hints = stage.querySelector('[data-scene="hints"]');
  const show = hints.textContent;
  const origin = location.protocol === 'file:' ? '*' : location.origin;
  function send(action) {
    phone.contentWindow.postMessage({ alienwareScene: action }, origin);
  }

  window.addEventListener('message', event => {
    if (event.source !== phone.contentWindow || (origin !== '*' && event.origin !== origin)) return;
    const state = event.data?.storefront;
    if (!state || state.ready) return;
    for (const button of stage.querySelectorAll('.aw-steps button')) {
      button.setAttribute('aria-pressed', String(button.dataset.scene === state.scene));
    }
    hints.setAttribute('aria-pressed', String(state.hints));
    hints.textContent = state.hints ? hints.dataset.hide : show;
  });

  for (const control of document.querySelectorAll('[data-scene]')) {
    control.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      send(control.dataset.scene);
      if (control.closest('article')) {
        phone.focus({ preventScroll: true });
        stage.scrollIntoView({ block: 'center' });
      }
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      send(entries.at(-1).isIntersecting ? 'resume' : 'pause');
    }).observe(phone);
  }
})();
