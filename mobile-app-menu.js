window.toggleMobileAppMenu = function(forceOpen) {
            const menu = document.getElementById('mobileAppMenu');
            if (!menu) return;
            const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !shouldOpen);
            menu.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
            document.body.classList.toggle('overflow-hidden', shouldOpen);
        };

        window.closeMobileAppMenu = function() {
            window.toggleMobileAppMenu(false);
        };

        window.openMobileAppSection = function(section) {
            window.closeMobileAppMenu();
            if (typeof window.switchSection === 'function') {
                window.switchSection(section);
            }
        };

        if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
            document.getElementById('mobileInstallCard')?.classList.add('hidden');
        }

        window.addEventListener('beforeinstallprompt', function(event) {
            event.preventDefault();
            window.__arcoDspInstallPrompt = event;
            document.getElementById('mobileInstallCard')?.classList.remove('hidden');
        });

        window.addEventListener('appinstalled', function() {
            window.__arcoDspInstallPrompt = null;
            document.getElementById('mobileInstallCard')?.classList.add('hidden');
            const message = document.getElementById('toastMessage');
            const box = document.getElementById('toastBox');
            if (message && box) {
                message.textContent = 'ARCO DSP berhasil dipasang di perangkat.';
                box.classList.remove('translate-y-20', 'opacity-0');
                setTimeout(() => box.classList.add('translate-y-20', 'opacity-0'), 3000);
            }
        });

        window.installArcoDSP = async function() {
            const promptEvent = window.__arcoDspInstallPrompt;
            if (!promptEvent) {
                const message = document.getElementById('toastMessage');
                const box = document.getElementById('toastBox');
                if (message && box) {
                    message.textContent = 'Buka menu browser lalu pilih “Tambahkan ke layar utama” atau “Install app”.';
                    box.classList.remove('translate-y-20', 'opacity-0');
                    setTimeout(() => box.classList.add('translate-y-20', 'opacity-0'), 4500);
                }
                return;
            }
            promptEvent.prompt();
            await promptEvent.userChoice;
            window.__arcoDspInstallPrompt = null;
            document.getElementById('mobileInstallCard')?.classList.add('hidden');
        };

        // PWA service worker only runs on HTTPS/localhost; Firebase and CDN traffic remain network-managed.
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
            window.addEventListener('load', function() {
                navigator.serviceWorker.register('./sw.js', { scope: './' })
                    .then(registration => console.info('[ARCO DSP] PWA service worker aktif:', registration.scope))
                    .catch(error => console.warn('[ARCO DSP] Service worker belum aktif:', error));
            });
        }
