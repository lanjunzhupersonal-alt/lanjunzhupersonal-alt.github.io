// The static host serves complete files. Separate segments let viewers seek without byte-range support.
const film = document.querySelector('.case-film video');
if (film && location.protocol !== 'file:') {
  const playlist = new URL(film.dataset.playlist, document.baseURI).href;
  const mp4 = film.querySelector('source').src;
  if (window.Hls && Hls.isSupported()) {
    const player = new Hls({autoStartLoad: false});
    player.on(Hls.Events.ERROR, (event, error) => {
      if (!error.fatal) return;
      const resume = !film.paused;
      player.destroy();
      film.src = mp4;
      if (resume) film.play().catch(() => {});
    });
    film.addEventListener('play', () => player.startLoad(), {once: true});
    player.loadSource(playlist);
    player.attachMedia(film);
  } else if (film.canPlayType('application/vnd.apple.mpegurl')) {
    film.addEventListener('error', () => { film.src = mp4; }, {once: true});
    film.src = playlist;
  }
}
