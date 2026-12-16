# Rewrite FC — Asset Requirements & Licensing Targets

## Mevcut Üretim Varlıkları (`apps/mobile/assets/`)
- `rewrite-fc-logo.jpg`: Resmi uygulama logosu (1024x1024, ~590 KB) — Splash, Auth, Hub ve App Icon.
- `visual-pack/clubs/<slug>/*`: 46 kulüp için renk tabanlı özgün geometrik kalkanlar (`logo_128.png`, `logo_512.png`) ve formalar (`kit_home_512.png`, `kit_away_512.png`).
- `visual-pack/organizations/<slug>/*`: 14 özgün renk tabanlı organizasyon amblemi.

## Eksik / İleride Üretilecek Opsiyonel Asset Listesi
| ID | Kullanım Ekranı | Hedef Çözünürlük | Format | Boyut Hedefi | Özgün Üretim Promptu |
|---|---|---|---|---|---|
| `stadium-tunnel-bg` | Maç Öncesi Tünel Sinematiği | 1080x1920 | WebP | < 120 KB | "Minimalist dark moody football stadium players tunnel at night, glowing green pitch light at the end, no logos, no text, vertical mobile framing" |
| `press-room-bg` | Basın Toplantısı & İmza | 1080x720 | WebP | < 90 KB | "Minimal dark modern football press conference desk with subtle emerald rim lighting, geometric backdrop without any sponsor logos" |
| `sfx-whistle-pack` | Maç Günü (İsteğe bağlı) | 44.1 kHz Mono | OGG/MP3 | < 80 KB | CC0 lisanslı hakem düdüğü, gol tezahüratı ve menü dokunma sesleri |

## Performans Hedefleri (Doğrulama Durumu)
- Yönetim ekranları 60 FPS: **Henüz fiziksel cihazda profillenmedi.**
- Orta segment 3D 30 FPS: **Henüz fiziksel cihazda profillenmedi (2D varsayılan fallback aktif).**
- İlk kurulum boyutu < 150 MB: **Henüz EAS production APK/IPA derlemesinde ölçülmedi.**
