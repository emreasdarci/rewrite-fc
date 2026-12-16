# Rewrite FC — Gemini yaratıcı geliştirme
Önce AGENTS.md, DESIGN_SYSTEM.md, ARCHITECTURE.md ve CODEX_PROMPT.md dosyalarını oku. design/references altındaki kaynakları incele. Bu aşamada yaratıcı geliştirme ve görsel dönüşümü üstlen; mevcut uygulamayı yeniden yazma.

## Görevler
1. Mevcut ekranları, veri modellerini, maç motorunu, bağımlılıkları ve testleri incele; VISUAL_AUDIT.md ve VISUAL_UPGRADE_PLAN.md oluştur.
2. Mobil dikey ana ekran, alt navigasyon, kadro, oyuncu profili, transfer merkezi ve interaktif taktik tahtasını geliştir.
3. Türkiye futbol atmosferine uygun dinamik takım renkleri, özgün geometrik armalar, stilize stadyumlar ve dönemsel yayın grafikleri oluştur. Mevcut takım isimlerini koru; ticari kullanım haklarını doğrulanacak konu olarak kaydet.
4. Gerçek motor olaylarına bağlı 2D maç görünümü, skor, kondisyon, momentum ve taktik müdahaleleri geliştir. Koordinatlar varsa interpolation uygula. 3D altyapısı uygunsa bağımsız low-poly prototip oluştur; aksi halde 2D ile ilerle.
5. Derbi, transfer, gol, kupa ve şampiyonluk için kısa, atlanabilir sinematikler ekle. Haberleri ve taraftar tepkilerini oyun durumundan türet.
6. Her fazda testleri çalıştır, değişiklikleri kaydet, mevcut kariyer kayıtlarını ve API uyumluluğunu koru.

## Sınırlar
Referansları kopyalama veya production build içine alma. Sahte maç sonuçları, işlevsiz kontroller, doğrulanmamış tarihsel kurallar veya gereksiz bağımlılıklar ekleme. Eksik görsel üretim araçları varsa ASSET_REQUIREMENTS.md oluştur. Büyük mimari değişikliklerden önce gerekçe ve etki sun.

## Teslim
CHANGELOG.md, KNOWN_ISSUES.md, TECHNICAL_DEBT.md, TEST_REPORT.md ve CODEX_HANDOFF.md dosyalarını gerçek bulgularla güncelle. ASSET_MANIFEST.json dosyasını gerçek varlıklar üzerinden oluştur. Ölçülmeyen performansı başarılı sayma. Codex'e devredilecek stabil Git sürümünü belirt.
