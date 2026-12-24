# Kaynaklar ve lisanslar

Bu klasör ApexFlow'un kitaplığını, sözlüğünü ve cümle bankasını taşır. `araclar/` klasöründeki betiklerle üretilir.

| Bölüm | Kaynak | Lisans |
|---|---|---|
| `kitap/` | Kamu malı kitaplar, [Project Gutenberg](https://www.gutenberg.org/) metinlerinden ([GITenberg](https://github.com/GITenberg) kopyaları). Yalnız yazarı ve çevirmeni 1956'dan önce ölmüş ya da hakkı sona ermiş eserler alındı. | Kamu malı |
| `kitap/hoca.json`, `kitap/kolay.json` | ApexFlow için yazıldı | Bu depo |
| `deneme/`, `sesler.json` | ApexFlow için yazıldı. Sınav biçimleri ÖSYM, IELTS ve ETS'nin yayımladığı bilgilere göre; hiçbir gerçek sınav sorusu kullanılmadı | Bu depo |
| `parca/` | `kitap/` içindeki kamu malı metinlerden seçildi | Kamu malı |
| `takvim.json`, `linkler.json` | [ÖSYM sınav takvimi](https://osym.gov.tr/Sayfa/SinavTakvimi) ve kurumların kendi sayfaları | Bağlantı |
| Ses kayıtları (bağlantı) | [LibriVox](https://librivox.org/) gönüllüleri, [Internet Archive](https://archive.org/) üzerinden | Kamu malı |
| `cumle/` ve sözlükteki çevirili örnekler | [Tatoeba](https://tatoeba.org/) cümleleri, [Tatoeba Challenge](https://github.com/Helsinki-NLP/Tatoeba-Challenge) derlemesinden; süzüldü ve düzeylere ayrıldı | [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/) |
| `sozluk/` anlam, okunuş | [Langle](https://github.com/stkhat/langle) verisi (Wiktionary ve Vikisözlük katkıcıları); süzüldü, biçimi değiştirildi, klasik kitaplardaki 890 kadar eksik kelime ve 129 eski anlam ApexFlow için eklendi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `sozluk/` tanım, eşanlam, kelime ailesi | [WordNet 3.1](https://wordnet.princeton.edu/), Princeton University | [WordNet lisansı](https://wordnet.princeton.edu/license-and-commercial-use) |
| `kelime-ek.json` düzeyleri | Octanove Vocabulary Profile C1/C2, [Open Language Profiles](https://github.com/openlanguageprofiles/olp-en-cefrj) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

`sozluk/` ve `kelime-ek.json` türetilmiş veridir ve CC BY-SA 4.0 ile paylaşılır.
Eski metinlerdeki ırkçı sözcük geçen öyküler alınmadı; değiştirilen birkaç cümle, kitabın kendi sayfasında belirtilir.
