# Vortex Launcher

PS5 & Steam Big Picture tarzı, Tauri v2 (Rust + Tokio + React + TypeScript + Tailwind CSS + Framer Motion) ile geliştirilmiş açık kaynaklı, ultra hızlı konsol oyun başlatıcısı (Windows & macOS).

**Resmi İndirme Sitesi:** https://vortex-launcher-seven.vercel.app

## Öne Çıkan Özellikler

- **PS5 Konsol Arayüzü**: Tam ekran koyu acrylic glass tasarım, sinematik cross-fade arka planlar, nefes alan odak halkası, 2:3 dikey güncel Steam & Epic kapakları ve PS5 tarzı Web Audio ses efektleri.
- **Kim Oynuyor? Profil Sistemi**: Argon2id korumalı profiller, isteğe bağlı 4 haneli konsol PIN kilidi, 12 hazır PS5 vektör avatarı + özel fotoğraf yükleme.
- **Tak-Çalıştır Gamepad Desteği (`useGamepad`)**: DualSense (PS5), DualShock 4 (PS4) ve Xbox kontrolcülerini otomatik tanır.
- **Tokio Asenkron Anında Başlatma**: Oyun açıldığı anda Vortex penceresini simge durumuna alır ve odağı oyuna (`AllowSetForegroundWindow`) devreder; oyun kapandığında otomatik tam ekrana döner.
- **Cross-Platform (Windows & macOS)**: Steam (`libraryfolders.vdf`), Epic Games, Roblox, Riot Games, XboxGames ve macOS `.app` + **Whisky / CrossOver** uyumluluk katmanı desteği.
- **Çok Dilli & Yerel Saat**: Sistem diline göre otomatik `TR | EN | FR | DE | ES` çeviri ve yerel saat dilimi.

## Geliştirme & Derleme

```bash
npm install
npm run app:dev     # Geliştirme modu (Tauri v2)
npm run app:build   # Üretim kurulum paketi (.exe/.msi veya .dmg)
```

## Code signing policy

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

- **Committers and reviewers**: [@KiroBey](https://github.com/KiroBey)
- **Approvers**: [@KiroBey](https://github.com/KiroBey)
- **Privacy policy**: This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it. Full details in [SECURITY.md](SECURITY.md) and our [Privacy Policy](https://vortex-launcher-seven.vercel.app/privacy.html).

## Lisans

Bu proje [MIT Lisansı](LICENSE) altında açık kaynak olarak yayımlanmaktadır.
