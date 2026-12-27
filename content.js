(() => {
  'use strict';

  // サイズとシアターモードの判定は CSS に任せ、設定だけを反映する。
  const root = document.documentElement;
  const defaults = { enabled: true, chatHeight: 300 };
  function apply({ enabled, chatHeight }) {
    const height = Math.min(480, Math.max(300, Number(chatHeight) || defaults.chatHeight));
    root.style.setProperty('--twitch-stack-chat-min', `${height}px`);
    root.classList.toggle('twitch-stack-enabled', enabled);
  }

  function load() {
    chrome.storage.sync.get(defaults, apply);
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && (changes.enabled || changes.chatHeight)) load();
  });
  load();
})();
