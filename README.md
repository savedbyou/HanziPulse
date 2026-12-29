# HanziPulse — HSK 3.0 Level 1 Companion + Android Widget

Aplikasi belajar 500 kosakata **HSK 3.0 Level 1** bareng maskot reversible **Bian (变 — 大熊猫 ↔ 小熊猫)**, lengkap dengan audio Mandarin HD, Kuis jebakan nada & kalimat, Kamus Grid 2 Kolom + 110 Keluarga Hanzi, Kalender Sprint & Punch-Card kustom, serta **Widget Home Screen & Notifikasi Lockscreen Android**.

## Jalankan di PC / Browser Lokal
```powershell
npm run dev
```
Buka `http://localhost:4173` di PC atau `http://<IP-lokal>:4173` di Chrome Android (Wi-Fi yang sama).

## Build APK Android Otomatis (~2–3 MB, Tanpa Install Android Studio!)
Proyek ini sudah dilengkapi proyek native Kotlin (`android/`) dan **GitHub Actions** (`.github/workflows/build-apk.yml`):

1. Buat repository baru di GitHub (boleh Private atau Public), lalu push isi folder `hanzi-pulse`:
   ```powershell
   git init
   git add .
   git commit -m "Initial HanziPulse Android app"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
2. Buka tab **Actions** di repository GitHub kamu → tunggu workflow **Build HanziPulse Android APK** selesai (~2–3 menit).
3. Klik run yang selesai → di bagian **Artifacts**, download **`HanziPulse-Android-APK`** → ekstrak `HanziPulse.apk` dan install di HP Android kamu (dan bisa langsung kamu share ke teman!).

## Cara Pasang Widget & Lockscreen di Android
- **Home Screen Widget**: Tekan lama layar utama Android → *Widgets* → cari **HanziPulse HSK 3.0** → pasang (bisa di-resize 2×2 atau 4×2, tombol **Dengar** dan **Berikutnya** langsung aktif!).
- **Notifikasi Lockscreen**: Buka aplikasi HanziPulse → tab **Widget** → tekan **Nyalakan** pada *Notifikasi Lockscreen Permanen* → izinkan notifikasi. Kartu kata lengkap dengan tombol **Dengar** & **Berikutnya** langsung muncul di layar kunci!
