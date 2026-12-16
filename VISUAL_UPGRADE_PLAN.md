# Rewrite FC — Visual & Simulation Upgrade Plan (v3.0)

## Faz Planı (Düşük Riskli, Geri Alınabilir Adımlar)
1. **Faz 1 — Analiz & Merkezi Token Sistemi:**
   - `VISUAL_AUDIT.md`, `VISUAL_UPGRADE_PLAN.md`, `ASSET_REQUIREMENTS.md`, `apps/mobile/assets/manifest.json`.
   - `apps/mobile/src/theme/tokens.ts`: `#080D14`, `#111923`, `#192431`, `#B8F34A`, `#D4AF37`, `#F4F6FA`, dinamik kulüp kontrast yardımcısı, `getEraVisualClass(seasonKey)` (`retro` | `transition` | `modern`), `Reduce Motion` desteği.
2. **Faz 2 — Kulüp Merkezi, Kadro, Oyuncu Profili & Daha Fazla:**
   - Alt menü: `Kulüp`, `Kadro`, `Taktik`, `Transfer`, `Daha Fazla` (Lig, Sağlık & Antrenman, Grup Sohbeti, Sosyal/Ayarlar, Reduce Motion).
   - `PlayerProfileModal.tsx`: Özgün stilize portre, 6 eksenli SVG radar, form/yorgunluk, sözleşme ve scout aralığı (gizli `potential` sızdırılmaz).
3. **Faz 3 — Taktik Motor Bağlantısı & Transfer İmza Duyurusu:**
   - `TacticsScreen` değişikliklerini paylaşılan taktik state'ine bağla -> `MatchBroadcastScreen` içindeki `simulateMatch()` çağrısına doğrudan ilet.
   - `TransferScreen` teklif/imza anında atlanabilir `İmza Duyurusu` sinematik kartı göster.
4. **Faz 4 — Motor Tabanlı Maç Günü & 2D İnterpolasyon:**
   - `MatchBroadcastScreen` içine gerçek `@rewrite-fc/engine` `simulateMatch()` akışını bağla (hardcoded skor yok!).
   - `MatchEvent.pitchPos` koordinatlarından 2D interpolasyon, canlı momentum çubuğu, olay akışı, canlı taktik/değişiklik müdahaleleri ve dönemsel skor grafiği (`1992–2005` retro, `2006–2015` geçiş, `2016+` modern).
5. **Faz 5 & 6 — İzole 3D Prototip & Atlanabilir Sinematikler:**
   - 3D sahneyi 2D fallback ile izole tut (sonucu asla belirlemez).
   - `CinematicOverlay.tsx`: Atlanabilir Stadyum Tüneli, Gol ve Resmi İmza katmanlı kartları (`Reduce Motion` uyumlu).
6. **Faz 7 — Optimizasyon, Regresyon & CHANGELOG:**
   - `pnpm lint`, `pnpm typecheck`, `pnpm test` çalıştır, tüm sonuçları ve ölçülmemiş performans hedeflerini dürüstçe raporla.
