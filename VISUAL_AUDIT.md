# Rewrite FC — Visual & Architecture Audit (v3.0)

## 1. Mevcut Mimari Özeti
- **Monorepo:** `pnpm` workspaces (`packages/engine`, `apps/server`, `apps/mobile`, `data/`).
- **Maç & Kural Motoru (`@rewrite-fc/engine`):** Saf TypeScript, fixed-point (`10000`), `mulberry32` PRNG, Zod şemaları, 10 sezon kural/fikstür/play-off/BAY motoru, çift taraflı muhasebe (`BigInt`), koç pazarı, milli takım arası ve maç öncesi antrenman. Görsel katmandan tamamen bağımsız (ESLint Zero Leakage Rule aktif).
- **Sunucu (`@rewrite-fc/server`):** Fastify v5 + Prisma (Supabase Frankfurt, 13+ tablo, RLS aktif) + Upstash Redis/BullMQ worker fence + `/v1/ws` protokolü + auth/guest + IP/Port audit log + E2EE sohbet/moderasyon.
- **Mobil (`@rewrite-fc/mobile`):** Expo SDK 58 (React Native 0.88 + Expo Web), 10 sezonluk görsel kalkan/forma paketi (`apps/mobile/assets/visual-pack/`), 2D SVG saha ve izole 3D `expo-gl`/`@react-three/fiber` sahnesi.

## 2. Referans Kategorileri İncelemesi (`design/references/`)
Tüm 7 kategori (`01_Mobile_Dashboard` .. `07_Historical_Seasons`) yalnızca uzak bağlantı referansları (`SOURCES.md`, `REFERENCES.html`) içerir; yerel telifli görsel dosyası bulunmamaktadır ve üretim build'ine dahil edilmemiştir.
- `01_Mobile_Dashboard`: Yoğun ama temiz bilgi hiyerarşisi, tarih + sonraki maç + 3'lü KPI + gelen kutusu + alt sekme.
- `02_Match_Simulation`: Canlı skor, dakika, 2D saha, momentum grafiği, olay akışı, canlı taktik/değişiklik.
- `03_Tactics`: Saha üstü diziliş düğümleri + 4 ana taktik sürgüsü (pres, tempo, genişlik, savunma çizgisi) gerçek motor parametrelerine bağlı.
- `04_Players_Transfers`: Özgün oyuncu kartı, özellik radarı, scout belirsizlik aralığı, transfer pazarlığı ve imza duyurusu.
- `05_Turkish_Stadiums`: Kulüp renkleriyle dinamik tribün ve stadyum atmosferi (resmî logo/sponsor yok).
- `06_Cinematics`: Kısa, atlanabilir tünel/gol/imza katmanlı kartları (büyük video dosyası yok).
- `07_Historical_Seasons`: 1992–2005 retro, 2006–2015 geçiş, 2016+ modern yayın görsel sınıfları (kurallar/VAR sadece `all_seasons_rules.json` kaynaklı).

## 3. Tespit Edilen Görsel & Etkileşim Boşlukları
1. **Renk & Token Uyumu:** Mevcut tokenlar `#0B1120` / `#10B981` kullanıyor; `CODEX_PROMPT.md` v3.0 hedef paleti `#080D14`, `#111923`, `#192431`, `#B8F34A`, `#D4AF37`, `#F4F6FA` olarak standardize edilmeli.
2. **Alt Menü & Daha Fazla:** Mevcut alt menüde `Lig` var; `Sağlık & Antrenman`, `Grup Sohbeti`, `Sosyal/Ayarlar` ve `Reduce Motion` ayarına tek yerden ulaşmak için `Daha Fazla` sekmesi gerekiyor.
3. **Oyuncu Profili & Radar:** Kadroda bir oyuncuya dokunulduğunda özgün portre + 6 eksenli radar + sözleşme + scout aralığı gösteren profil sayfası eksik.
4. **Maç Ekranı Motor Bağlantısı:** `MatchBroadcastScreen` şu an yerel sayaçla demo skor gösteriyor; doğrudan `@rewrite-fc/engine` `simulateMatch()` olay akışına, momentum çubuğuna, gerçek koordinat interpolasyonuna ve dönemsel skorboard estetiğine bağlanmalı.
5. **Taktik -> Motor Bağlantısı:** `TacticsScreen` üzerindeki pres/tempo/genişlik/savunma çizgisi değerleri paylaşılan kariyer state'ine yazılıp maç simülasyonuna aktarılmalı.
6. **Sinematik Katmanlar & Asset Manifest:** Atlanabilir tünel/gol/imza kartları ve `apps/mobile/assets/manifest.json` kaydı eklenmeli.

## 4. Marka ve İsim Kullanım Hakları Doğrulama Listesi
- [ ] Kulüp ve oyuncu `realName` kayıtları varsayılan modda (`DISPLAY_NAME_MODE=real`) gösterilir; mağaza incelemesi / telif gereksinimi için `DISPLAY_NAME_MODE=alias` güvenlik anahtarı tüm uç noktalarda korunmuştur.
- [ ] Kulüp armaları yalnızca renk/desen tabanlı özgün geometrik kalkanlardır; tescilli kulüp/TFF/UEFA/FIFA logosu veya sponsor markası kullanılmamıştır.
- [ ] `design/references/` klasörü `apps/mobile/assets/` dışındadır ve Metro/Expo bundle'ına dahil edilmez.
