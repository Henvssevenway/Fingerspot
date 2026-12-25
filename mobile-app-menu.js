/* ARCO DSP — Mobile App Menu, PWA Install & Service Worker Controller */
(() => {
    const PWA_SCOPE = '/Fingerspot/';
    const SW_URL = '/Fingerspot/sw.js';

    let toastTimer = null;

    function getElements() {
        return {
            menu: document.getElementById('mobileAppMenu'),
            backdrop: document.getElementById('mobileNavBackdrop'),
            installCard: document.getElementById('mobileInstallCard'),
            toastBox: document.getElementById('toastBox'),
            toastMessage: document.getElementById('toastMessage')
        };
    }

    function showArcoToast(text, duration = 3000) {
        const { toastBox, toastMessage } = getElements();
        if (!toastBox || !toastMessage) return;

        toastMessage.textContent = text;
        toastBox.classList.remove('translate-y-20', 'opacity-0');

        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toastBox.classList.add('translate-y-20', 'opacity-0');
        }, duration);
    }

    function isStandaloneMode() {
        return (
            (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
            window.navigator.standalone === true
        );
    }

    function syncInstallCardVisibility() {
        const { installCard } = getElements();
        if (!installCard) return;

        if (isStandaloneMode()) {
            installCard.classList.add('hidden');
            return;
        }

        if (window.__arcoDspInstallPrompt) {
            installCard.classList.remove('hidden');
        }
    }

    function syncMobileTabState(section) {
        if (!section) return;
        document.querySelectorAll('.mobile-tab-btn[data-section]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.section === section);
        });
    }

    window.toggleMobileAppMenu = function toggleMobileAppMenu(forceOpen) {
        const { menu, backdrop } = getElements();
        if (!menu) return;

        const isOpen =
            document.body.classList.contains('mobile-menu-open') ||
            !menu.classList.contains('hidden');
        const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !isOpen;

        menu.classList.toggle('hidden', !shouldOpen);
        menu.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');

        if (backdrop) {
            backdrop.classList.toggle('hidden', !shouldOpen);
            backdrop.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
        }

        document.body.classList.toggle('mobile-menu-open', shouldOpen);
        document.body.classList.toggle('overflow-hidden', shouldOpen);
        syncInstallCardVisibility();
    };

    window.closeMobileAppMenu = function closeMobileAppMenu() {
        window.toggleMobileAppMenu(false);
    };

    window.openMobileAppSection = function openMobileAppSection(section) {
        window.closeMobileAppMenu();
        syncMobileTabState(section);

        if (typeof window.switchSection === 'function') {
            window.switchSection(section);
        }
    };

    window.installArcoDSP = async function installArcoDSP() {
        const promptEvent = window.__arcoDspInstallPrompt;

        if (!promptEvent) {
            const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
            showArcoToast(
                isIos
                    ? 'Di Safari iOS: ketuk Bagikan lalu pilih “Tambahkan ke Layar Utama”.'
                    : 'Buka menu browser lalu pilih “Tambahkan ke layar utama” atau “Install app”.',
                4500
            );
            return;
        }

        promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        window.__arcoDspInstallPrompt = null;
        syncInstallCardVisibility();

        if (choice && choice.outcome === 'accepted') {
            showArcoToast('Pemasangan ARCO DSP dimulai.', 3000);
        }
    };

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            window.closeMobileAppMenu();
        }
    });

    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        window.__arcoDspInstallPrompt = event;
        syncInstallCardVisibility();
    });

    window.addEventListener('appinstalled', () => {
        window.__arcoDspInstallPrompt = null;
        const { installCard } = getElements();
        installCard?.classList.add('hidden');
        showArcoToast('ARCO DSP berhasil dipasang di perangkat.', 3000);
    });

    if (window.matchMedia) {
        const displayModeQuery = window.matchMedia('(display-mode: standalone)');
        displayModeQuery.addEventListener?.('change', syncInstallCardVisibility);
    }

    document.addEventListener('DOMContentLoaded', () => {
        syncInstallCardVisibility();
    });

    // Service Worker hanya aktif di HTTPS/localhost; Firebase & CDN tetap network-managed.
    const isLocalhost =
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';

    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || isLocalhost)) {
        window.addEventListener('load', () => {
            navigator.serviceWorker
                .register(SW_URL, { scope: PWA_SCOPE })
                .then((registration) => {
                    console.info('[ARCO DSP] PWA service worker aktif:', registration.scope);
                })
                .catch((error) => {
                    console.warn('[ARCO DSP] Service worker belum aktif:', error);
                });
        });
    }
})();
