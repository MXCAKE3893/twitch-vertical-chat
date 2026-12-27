const backgroundAdsInput = document.getElementById('backgroundAds');
const enabledInput = document.getElementById('enabled');
const chatHeightInput = document.getElementById('chatHeight');
const chatHeightValue = document.getElementById('chatHeightValue');
const status = document.getElementById('status');

function showStatus(message) {
  status.textContent = message;
  window.setTimeout(() => {
    if (status.textContent === message) status.textContent = '';
  }, 1800);
}

function saveSettings() {
  const settings = {
    enabled: enabledInput.checked,
    backgroundAds: backgroundAdsInput.checked,
    chatHeight: Number(chatHeightInput.value)
  };
  chatHeightValue.textContent = `${settings.chatHeight}px`;
  chrome.storage.sync.set(settings, () => {
    showStatus(chrome.runtime.lastError ? '保存できませんでした' : '保存しました');
  });
}

backgroundAdsInput.addEventListener('change', saveSettings);
enabledInput.addEventListener('change', saveSettings);
chatHeightInput.addEventListener('input', () => {
  chatHeightValue.textContent = `${chatHeightInput.value}px`;
});
chatHeightInput.addEventListener('change', saveSettings);

chrome.storage.sync.get({ enabled: true, chatHeight: 300, backgroundAds: true }, (items) => {
  if (chrome.runtime.lastError) {
    showStatus('設定を読み込めませんでした');
    return;
  }
  backgroundAdsInput.checked = items.backgroundAds;
  enabledInput.checked = items.enabled;
  chatHeightInput.value = items.chatHeight;
  chatHeightValue.textContent = `${chatHeightInput.value}px`;
});
