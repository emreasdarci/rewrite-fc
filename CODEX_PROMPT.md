# Rewrite FC — Mobile Visual & Simulation Overhaul v3.0

Mevcut iOS/Android Türkiye Süper Ligi tarihsel futbol menajerlik projesini geliştir; sıfırdan yazma. Senior mobile game developer, UI/UX designer ve simulation engineer olarak hareket et.

## 1. Referanslar
`design/references/` altındaki yedi kategori, SOURCES.md ve REFERENCES.html dosyalarını incele. Bunlar uzak kaynak bağlantılarıdır, yerel görsel dosyaları değildir. Erişilemeyen kaynakları raporla. Görselleri, arayüzleri, logoları ve kompozisyonları birebir kopyalama; yalnızca minimal görsel yoğunluk, hiyerarşi, futbol atmosferi ve etkileşim yaklaşımından esinlen. Referansları runtime veya production build içine alma. Uygulama için özgün SVG, procedural varlık ve uygun lisanslı asset kullan.

## 2. Analiz
AGENTS.md, mevcut mimari, ekranlar, API, veri tabanı, maç motoru, multiplayer ve asset kayıtlarını incele. VISUAL_AUDIT.md ve VISUAL_UPGRADE_PLAN.md oluştur. Çalışan özellikleri ve kariyer kayıtlarını koru. Büyük mimari değişiklikleri gerekçelendir ve onay iste.

## 3. Sanat yönetimi
Minimal Cinematic Turkish Football Management. Dikey mobil, 360–430 dp, safe area, tek elle kullanım, 44–48 dp dokunma hedefleri, alt navigasyon ve bottom sheet. Koyu lacivert/antrasit (#080D14, #111923, #192431), kontrollü yeşil #B8F34A, altın #D4AF37, açık metin #F4F6FA. Merkezi token sistemi. Aşırı neon, gradient, gölge ve animasyon yok. Kulüp renkleri dinamik; kontrastı koru. Takım isimlerini mevcut veriden al; armalar yalnızca renklerden oluşan özgün geometrik işaretler olsun. Marka ve isim kullanım haklarını doğrulama listesine ekle.

## 4. Yedi referans kategorisinin uygulanması
- 01: Kulüp merkezi; tarih, sonraki maç, sıralama, form, moral, bütçe, gelen kutusu ve Devam Et. Alt menü: Kulüp, Kadro, Taktik, Transfer, Daha Fazla.
- 02: Canlı skor, dakika, 2D saha, momentum, olay akışı, kondisyon, taktik ve oyuncu değişiklikleri. Koordinatlar varsa interpolation; yoksa açıkça olay tabanlı sunum. 3D ancak bağımsız prototip başarılıysa: low-poly, ortak rig, dinamik forma, instancing, LOD, yayın kamerası. Görsel katman sonucu belirlemez.
- 03: Dokunma/sürükleme ile diziliş, roller, pres, tempo, genişlik, savunma çizgisi; değişiklikler gerçek motor parametrelerine bağlanmalı.
- 04: Özgün stilize portreler, radar, form, sözleşme, scout belirsizliği, transfer pazarlığı ve imza duyurusu. Gerçek oyun verisi kullan.
- 05: Türkiye tribün kültürü, takım renkleri, derbi atmosferi, özgün stadyum geometrileri. Resmî logo/sponsor kullanma.
- 06: Tünel, soyunma odası, basın toplantısı, gol, transfer, kupa; kısa ve atlanabilir katmanlı görseller, parallax, hafif efektler, isteğe bağlı ses ve titreşim. Büyük video dosyaları kullanma.
- 07: 1999–2005 retro gazete ve skor grafikleri; 2006–2015 geçiş dönemi; 2016 sonrası modern yayın estetiği. Bunlar görsel sınıflardır; VAR ve diğer kurallar yalnızca doğrulanmış sezon paketinden gelir.

## 5. Yaşayan dünya
Derbi, taraftar tepkisi, yönetim güveni, transfer söylentisi, sakatlık, genç yetenek, teknik direktör değişimi ve şampiyonluk olaylarını gerçek oyun durumundan türet. Geleceği zorunlu olarak tarihsel sonuca bağlama. Sahte istatistik üretme.

## 6. Asset ve performans
Referansları assets/ dışında tut. manifest.json ile id, yol, format, boyut, kaynak, lisans, fallback ve kullanım ekranı kaydet. Eksikler için ASSET_REQUIREMENTS.md içinde çözünürlük, üretim promptu ve boyut hedefi yaz. SVG/WebP, lazy loading, önbellek, liste sanallaştırma, texture atlas, LOD, instancing ve Reduce Motion. Yönetim 60 FPS, orta segment 3D 30 FPS ve ilk kurulum 150 MB hedefleri ölçülmeden sağlandı denmesin. 2D fallback sun.

## 7. Multiplayer
Sunucu otoriteli sonuç, sıralı olaylar, reconnect, mevcut API ve kariyer uyumluluğu. Kozmetik değişiklikler rekabet avantajı sağlamasın.

## 8. Fazlar ve kabul
1. Analiz/token sistemi. 2. Ana ekran/kadro/profil. 3. Taktik/transfer/haber. 4. Maç günü/2D. 5. Bağımsız 3D prototip. 6. Sinematik/tarihsel atmosfer. 7. Optimizasyon ve regresyon.
Her faz sonunda lint, typecheck, mevcut ve yeni testler, değişen dosyalar, ekran görüntüleri (ortam destekliyorsa), ölçülen performans, eksikler ve CHANGELOG. Çalışmayan buton, sahte backend, hardcoded sonuç, izinsiz veri silme veya gereksiz bağımlılık yok. Eksik özellikleri tamamlandı diye raporlama. Önce düşük riskli ve geri alınabilir adımları uygula.
