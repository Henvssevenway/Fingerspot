# ARCO DSP — Paket PWA untuk GitHub Pages

## Isi paket
- `index.html` — aplikasi ARCO DSP dengan navigasi bawah ala aplikasi mobile.
- `manifest.webmanifest` — identitas aplikasi dan icon PWA ukuran 192×192 serta 512×512.
- `mobile-app-menu.js` — JavaScript menu mobile, aksi navigasi, dan prompt instalasi.
- `sw.js` — service worker untuk shell aplikasi dan icon; data absensi/Firebase tidak disimpan oleh cache ini.
- `icons/` — dua icon ARCO DSP.

## Cara pasang ke GitHub
1. Buka repository GitHub tempat aplikasi ARCO DSP berada.
2. Upload seluruh isi folder paket ini ke folder utama repository (root), bukan folder ZIP-nya.
3. Pastikan file utama bernama `index.html` dan sejajar dengan `manifest.webmanifest` serta `sw.js`.
4. Pastikan dua icon ada pada `icons/arco-dsp-icon-192.png` dan `icons/arco-dsp-icon-512.png`.
5. Buka **Settings → Pages**, pilih branch yang digunakan (misalnya `main`) dan folder `/ (root)`, lalu Save.
6. Buka alamat GitHub Pages menggunakan HTTPS. Muat ulang halaman satu kali agar service worker aktif.
7. Pada Android/Chrome pilih **Install app** atau **Add to Home screen**. Pada iPhone/iPad gunakan Safari → Share → **Add to Home Screen**.

## Navigasi mobile
- Bar bawah: Beranda, Ketepatan, Dept., Log, dan Menu.
- Tombol Menu menampilkan Upload Data, Data Mentah, Pengaturan Jam, dan Developer (Developer tetap dibatasi untuk role DEV).
- Setiap pilihan membuka section pada tab halaman yang sama; fungsi dan role permission yang sudah ada tetap digunakan.

## Catatan penting
PWA perlu dijalankan dari HTTPS (GitHub Pages sudah menggunakan HTTPS), bukan dengan membuka file HTML langsung (`file://`). Aplikasi masih memerlukan koneksi internet untuk Firebase dan library eksternal yang dipakai oleh halaman. Service worker hanya meng-cache shell halaman dan icon, bukan data absensi.
