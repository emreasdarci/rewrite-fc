# Rewrite FC — Changelog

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
