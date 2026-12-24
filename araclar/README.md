# Kaynak derleyicileri

`kaynak/` klasörünü üretir. Ham veri depoda durmaz; yolu ortam değişkeniyle verilir.

```
export METIN=<gutenberg metinleri (1661.txt, 345.txt ...)>
export VERI=<langle, wordnet-db, tatoeba, octanove dosyaları>
python3 kitap.py        # kitaplar + kitaplik.json
python3 cumle.py        # cümle bankası
python3 sozluk.py       # sözlük
python3 kelime_ek.py    # C1/C2 kelime kartları
node bicim.mjs <apexfloww klasörü> $VERI   # düzensiz çekimler
node parca.mjs <apexfloww klasörü>         # harf tamamlama parçaları
python3 sesler.py                         # Ses Laboratuvarı çiftleri
python3 deneme/derle.py                   # tam denemeler
node surum.mjs                            # her değişiklikten sonra: sayılar ve sürüm
```

Yeni kitap: `kitaplar.py` içindeki `K` listesine bir satır; ses kaydı varsa `SES`'e bir satır.
Sade metin: `sade.py`. Uygulama kodu değişmez.

`ek_sozluk.txt`: kaynak sözlükte olmayan kelimeler ve klasiklerdeki eski anlamlar (`[eski]` bölümü).
Bir satır eklemek yeter: `kelime=Türkçesi`. Sonra `sozluk.py` ile `bicim.mjs` çalıştırılır.

`deneme/`: tam denemelerin düz metin kaynakları. `python3 deneme/derle.py` denetler ve `kaynak/deneme/` altına yazar.

Yalnız deneme, ses çifti, takvim ya da bağlantı değiştiyse ham veri gerekmez: ilgili betik ve ardından `surum.mjs` yeter.
