# Rewrite FC — Changelog

## v3.1.0 (fc.rar Arayüz Referansları — Özgün Mobil UI/UX Entegrasyonu)
- **Referans İlhamlı Özgün Ekranlar (Kopyalama/Marka Kullanımı Yok):**
  - `PressConferenceModal.tsx`: Muhabir katılımcı şeridi, canlı atmosfer göstergesi, beden dili/tavir seçici (`Sakin / Gülümse / Ellerini Aç / Sert Bak`) ve 3 tonlu yanıt kartları (`POZİTİF / TEMKİNLİ / SERT`).
  - `LockerRoomModal.tsx`: Taktik tahtası SVG illüstrasyonlu maç öncesi ve canlı maç kenar/soyunma odası konuşma ekranı.
  - `HubScreen.tsx`: 3 takımlık **Canlı Puan Durumu Penceresi**, 7 günlük **Haftalık Kulüp Takvimi**, **REWRITE SPOR** dönem gazetesi manşet kartı ve Hızlı Erişim (Basın Toplantısı & Soyunma Odası) kartları eklendi.
  - `MatchBroadcastScreen.tsx`: `1x / 2x / 4x` hız kontrolü, mor çerçeveli **VAR Karar Ekranı**, 11 oyunculu **Canlı Reyting & Kondisyon Şeridi**, 4 sekmeli canlı analiz paneli (`Akış`, `İstatistik` çubukları, `Pas Ağı` SVG haritası, `Kadrolar`) ve canlı `Konuşma` butonu eklendi.
  - `PlayerProfileModal.tsx`: 8 eksenli çift katmanlı (oyuncu + lig ortalaması) SVG radar, 5 segmentli `Sol Ayak / Sağ Ayak` gücü, Boy/İtibar/Kişilik, Özel Yetenekler (Traits) ve `Lig Kıyaslama (Fark %)` sekmesi eklendi.
  - `SigningCeremonyModal.tsx`: Çift renkli stadyum tüneli parlamalı ve forma numaralı özgün imza töreni afişi eklendi.
- **Doğrulama:** `pnpm lint` (0 hata), `pnpm typecheck` (3/3 paket geçti), `pnpm test` (63/63 test geçti).

## v3.0.0 (Mobile Visual & Simulation Overhaul — CODEX_PROMPT.md Faz 1–7)
- **Faz 1 (Analiz & Token Sistemi):**
  - `VISUAL_AUDIT.md`, `VISUAL_UPGRADE_PLAN.md`, `ASSET_REQUIREMENTS.md` ve `apps/mobile/assets/manifest.json` oluşturuldu.
  - `apps/mobile/src/theme/tokens.ts` minimal koyu lacivert/antrasit (`#080D14`, `#111923`, `#192431`), kontrollü yeşil (`#B8F34A`), altın (`#D4AF37`) ve açık metin (`#F4F6FA`) paletine geçirildi; `getHistoricalVisualEra()` (`retro` / `transition` / `modern`) ve `getReadableClubAccent()` eklendi.
- **Faz 2 (Kulüp / Kadro / Oyuncu Profili / Daha Fazla):**
  - Alt navigasyon `Kulüp`, `Kadro`, `Taktik`, `Transfer`, `Daha Fazla` olarak güncellendi (`MoreScreen.tsx` altında Lig, Sağlık & Antrenman, E2EE Grup Sohbeti, Basın/UGC, `Reduce Motion`, Sezon Değiştir ve Çıkış).
  - `PlayerProfileModal.tsx`: Özgün prosedürel kulüp formalı portre, 6 eksenli SVG özellik radarı (`HIZ/ŞUT/PAS/DRİB/SAV/FİZ`), form, kondisyon, sözleşme ve scout aralığı (gizli `potential` sızdırılmaz).
- **Faz 3 (Taktik -> Motor & İmza Duyurusu):**
  - `TacticsScreen.tsx` pres/tempo/genişlik/savunma çizgisi parametreleri paylaşılan `TeamTactics` state'ine bağlandı ve gerçek `@rewrite-fc/engine` `simulateMatch()` çağrısına aktarıldı.
  - `TransferScreen.tsx` içine atlanabilir `İmza Duyurusu` sinematik kartı eklendi.
- **Faz 4–6 (Motor Tabanlı Maç Günü, 2D İnterpolasyon, 3D Prototip & Sinematikler):**
  - `MatchBroadcastScreen.tsx` hardcoded demo skordan çıkarılarak gerçek `@rewrite-fc/engine` `simulateMatch()` olay akışına, `pitchPos` koordinat interpolasyonuna, canlı momentum çubuğuna, dönemsel skorboard estetiğine (`RETRO` / `KLASİK` / `MODERN`) ve atlanabilir `Stadyum Tüneli` sinematiğine (`CinematicOverlay.tsx`, `Reduce Motion` destekli) bağlandı.
  - 3D prototip (`Pitch3DScene.tsx`) izole ve 2D fallback korumalı bırakıldı; görsel katman maç sonucunu belirlemez.
- **Bilinen Ölçülmemiş Hedefler (Dürüst Kayıt):**
  - Fiziksel orta segment mobil cihazda 60 FPS yönetim / 30 FPS 3D profillemesi ve EAS production APK/IPA < 150 MB boyutu henüz cihazda ölçülmemiştir.
