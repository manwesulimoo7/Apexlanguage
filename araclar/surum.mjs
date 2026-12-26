// Sayıları ve sürümü yeniler: kaynak/bilgi.json. Bu klasörde bir şey değişince son adım budur.
// Uygulama açılışta bu dosyaya bakar; sürüm değiştiyse telefondaki eski kopyaları siler.
import fs from "fs";
const kok = new URL("../kaynak/", import.meta.url).pathname, oku = (f) => JSON.parse(fs.readFileSync(kok + f, "utf8")), top = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const K = oku("kitaplik.json").k, D = oku("deneme/dizin.json").d;
const say = (f) => { const d = fs.existsSync(kok + f + "/dizin.json") ? oku(f + "/dizin.json").d : []; return [d.reduce((a, x) => a + (x.set || 1), 0), d.reduce((a, x) => a + x.q, 0)]; };   // [birim, soru]
const bilgi = {
  v: +new Date().toISOString().slice(0, 16).replace(/\D/g, ""), kitap: K.length, bolum: K.reduce((a, x) => a + x.b.length, 0), kelime: K.reduce((a, x) => a + x.n, 0),
  ses: Math.round(K.reduce((a, x) => a + (x.sn || 0), 0) / 3600), madde: fs.readFileSync(kok + "sozluk/ozet.tsv", "utf8").split("\n").filter((l) => l && !l.includes("\t>")).length,
  cumle: top(oku("cumle/dizin.json").n), parca: top(oku("parca/dizin.json").n), cift: oku("sesler.json").s.reduce((a, x) => a + x.c.length, 0), deneme: D.length, soru: D.reduce((a, x) => a + x.n, 0),
  okuma: say("okuma"), ders: say("ders"), dinleme: say("dinleme"), paket: say("paket"), yazma: oku("yazma.json").t.length,
  dosya: oku("dosya/dizin.json").d.reduce((a, x) => [a[0] + x.kel, a[1] + x.q], [0, 0]),                                       // [kelime, görev]
  kopru: oku("kopru/dizin.json").w.split(" ").length,                                                                         // sınav cümlesi olan kelime
  konusma: (() => { const k = (f) => oku("konusma/" + f + ".json").d, i = k("ielts"), m = k("mulakat"), t = k("tekrar"), s = k("karsilikli");
    return { set: i.length + m.length + t.length, soru: i.reduce((a, x) => a + x.p1.reduce((b, p) => b + p.qs.length, 0) + 2 + x.p3.length, 0) + m.reduce((a, x) => a + x.qs.length, 0),
      cumle: t.reduce((a, x) => a + x.lines.length, 0), sahne: s.length, soz: s.reduce((a, x) => a + x.t.filter((y) => y[0] === "b").length, 0) }; })(),
};
fs.writeFileSync(kok + "bilgi.json", JSON.stringify(bilgi)); console.log(bilgi);
