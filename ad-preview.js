(() => {
  'use strict';

  // Twitch が広告と同時に提供する別のライブ映像だけを利用する。
  const adSelector = [
    '[data-a-target="video-ad-label"]', '[data-a-target="video-ad-countdown"]',
    '[data-test-selector="ad-banner-default-text"]', '.video-ads__container',
    'button[aria-label*="この広告"]', 'button[aria-label*="this ad" i]'
  ].join(',');
  let timer, active;

  function playing(video) {
    return video.videoWidth && video.readyState >= 2 && !video.paused && !video.ended &&
      video.clientWidth > 0 && video.clientHeight > 0;
  }

  function findPair() {
    if (document.fullscreenElement || (document.hidden && !active)) return;
    const player = document.querySelector('.persistent-player--theatre');
    const column = document.querySelector('.right-column--theatre:not(.right-column--collapsed)');
    if (!player || !column) return;
    const hasChatPlayer = column.matches('.right-column--host-player-above-chat') ||
      column.querySelector('[class*="right-column__toggle-visibility--with-chat-video-player"]');
    if (!hasChatPlayer && ![...player.querySelectorAll(adSelector)].some(el => el.getClientRects().length)) return;

    const preview = [...document.querySelectorAll('video')].find(v => playing(v) &&
      !player.contains(v) && !v.closest('.chat-room, .tw-tower, .preview-card') &&
      (column.contains(v) || (hasChatPlayer && v.getBoundingClientRect().top >= 0 &&
        v.getBoundingClientRect().top < 200 && v.clientWidth <= 480)));
    const main = [...player.querySelectorAll('video')].filter(playing);
    if (!preview || !main.length) return;
    return { player, preview, main };
  }

  function stop() {
    if (!active) return;
    const { canvas, preview, frame, audio } = active;
    active = null;
    preview.cancelVideoFrameCallback(frame);
    canvas.remove();
    for (const [video, muted, volume] of audio) {
      if (video === preview) video.volume = volume;
      video.muted = muted;
    }
  }

  function start(pair) {
    const { player, preview, main } = pair;
    const canvas = document.createElement('canvas');
    canvas.className = 'twitch-stack-live-preview';
    const ctx = canvas.getContext('2d');
    if (!ctx || !preview.requestVideoFrameCallback) return;
    const audio = [preview, ...main].map(v => [v, v.muted, v.volume]);
    const state = active = { ...pair, canvas, audio, lastFrame: performance.now() };
    function draw(now) {
      if (active !== state) return;
      if (!preview.videoWidth || !preview.videoHeight) return stop();
      if (canvas.width !== preview.videoWidth || canvas.height !== preview.videoHeight) {
        canvas.width = preview.videoWidth;
        canvas.height = preview.videoHeight;
      }
      try {
        ctx.drawImage(preview, 0, 0);
      } catch {
        stop();
        return;
      }
      if (!canvas.isConnected) {
        player.append(canvas);
        const audible = main.find(v => !v.muted && v.volume > 0);
        for (const video of main) video.muted = true;
        if (audible) preview.volume = audible.volume;
        preview.muted = !audible;
      }
      state.lastFrame = now;
      state.frame = preview.requestVideoFrameCallback(draw);
    }
    state.frame = preview.requestVideoFrameCallback(draw);
  }

  function update() {
    const pair = findPair();
    if (active && (pair?.preview !== active.preview || pair.player !== active.player ||
      pair.main.length !== active.main.length || pair.main.some((v, i) => v !== active.main[i]) ||
      (!document.hidden && performance.now() - active.lastFrame > 2000))) stop();
    if (!active && pair) start(pair);
  }

  function configure(enabled) {
    clearInterval(timer);
    stop();
    if (enabled) {
      update();
      timer = setInterval(update, 400);
    }
  }
  chrome.storage.sync.get({ backgroundAds: true }, prefs => configure(prefs.backgroundAds));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.backgroundAds) configure(changes.backgroundAds.newValue);
  });
  window.addEventListener('pagehide', stop);
  document.addEventListener('fullscreenchange', stop);
  document.addEventListener('visibilitychange', () => {
    if (active) active.lastFrame = performance.now();
    update();
  });
})();
