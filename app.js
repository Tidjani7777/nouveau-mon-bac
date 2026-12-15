// 1. Enregistrement du Service Worker pour la PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Erreur Service Worker :', err);
    });
  });
}

let deferredPrompt = null;

const installButtons = [
  document.getElementById('install-btn'),
  document.getElementById('hero-install-btn'),
].filter(Boolean);

const iosModal = document.getElementById('ios-modal');
const closeIosModalBtn = document.getElementById('close-ios-modal');
const doneIosModalBtn = document.getElementById('done-ios-modal');
const iosModalBackdrop = document.getElementById('ios-modal-backdrop');

function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isWebkit = /WebKit/.test(ua);
  const isCriOSOrFxiOS = /CriOS|FxiOS/.test(ua);
  return isIos && isWebkit && !isCriOSOrFxiOS;
}

function updateInstalledState() {
  if (isStandaloneMode()) {
    document.body.classList.add('is-installed');
  } else {
    document.body.classList.remove('is-installed');
  }
}

function openIosModal() {
  if (iosModal) iosModal.classList.remove('hidden');
}

function closeIosModal() {
  if (iosModal) iosModal.classList.add('hidden');
}

updateInstalledState();

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  updateInstalledState();
});

installButtons.forEach((btn) => {
  btn.addEventListener('click', async () => {
    if (isStandaloneMode()) {
      updateInstalledState();
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      return;
    }

    if (isIosSafari()) {
      openIosModal();
      return;
    }

    openIosModal();
  });
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  updateInstalledState();
});

[closeIosModalBtn, doneIosModalBtn, iosModalBackdrop].forEach((el) => {
  if (el) el.addEventListener('click', closeIosModal);
});
