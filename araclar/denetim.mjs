/* İçerik denetimi.  node araclar/denetim.mjs [uygulama klasörü]
   1. Her soruyu tek tek yoklar: kimlik, anahtar, şık tekrarı, açıklama, kanıtın metinde geçmesi, ders bağı, eksik metin ya da ses.
   2. Birbirinin aynısı ya da çok benzeri soruları ve metinleri arar; bir denemeyle aynı konuyu anlatan çalışma metnini de bulur
      (öğrenci konuyu önceden okursa deneme sorusu ele verilmiş olur).
   3. Doğru şıkkın uzunluğuna ve harflere dağılımına bakar.
   4. Anahtarsız çözüm kaydını (kor.mjs) içerikle karşılaştırır: soru sonradan değiştiyse kayıt geçersizdir.
   5. Gerçek sayıları araclar/DENETIM.md dosyasına yazar. Hata varsa çıkış kodu 1'dir.
   Bu bir makine denetimidir; insan editör onayı yerine geçmez. */
import fs from "node:fs";
import path from "node:path";
import { hepsi, malzemeler, oku, duz, sozcukler, iz } from "./sorular.mjs";

const BURASI = new URL("./", import.meta.url).pathname, H = hepsi(), M = malzemeler();
const hata = [], uyari = [], ekle = (l, tur, id, ne) => l.push([tur, id, ne]);
const DERSLER = new Set(["a1", "a2", "b1", "b2", "c1", "c2"].flatMap((lv) => oku(`ders/${lv}.json`).d.map((d) => d.id)));
const govde = (q) => [...(q.metin || []), ...(q.ses || []).map((s) => s[1]), ...(q.pt ? [q.pt] : [])].join(" \n ");
const MCQ = (q) => q.tur === "mcq" && q.o && typeof q.a === "number";

/* ---------- 1. tek tek ---------- */
const gorulen = new Set();
for (const q of H) {
  if (gorulen.has(q.id)) ekle(hata, "kimlik", q.id, "aynı kimlik iki kez"); gorulen.add(q.id);
  if (MCQ(q)) {
    if (!(q.a >= 0 && q.a < q.o.length)) ekle(hata, "anahtar", q.id, "anahtar şıkların dışında");
    const d = q.o.map(duz); if (new Set(d).size !== d.length) ekle(hata, "şık", q.id, "iki şık aynı");
    if (["YDS", "YOKDIL"].includes(q.sinav) && q.o.length !== 5) ekle(hata, "şık", q.id, `${q.o.length} şık, sınavda 5`);
    if (q.sinav === "TOEFL" && q.o.length !== 4) ekle(hata, "şık", q.id, `${q.o.length} şık, sınavda 4`);
  } else if (q.tur === "tfng" && !["T", "F", "NG"].includes(q.a)) ekle(hata, "anahtar", q.id, "T / F / NG değil: " + q.a);
  else if (q.tur === "ynng" && !["Y", "N", "NG"].includes(q.a)) ekle(hata, "anahtar", q.id, "Y / N / NG değil: " + q.a);
  else if (["fill", "dizi", "harf"].includes(q.tur) && !(q.yanit && q.yanit.length && q.yanit.every((x) => String(x).trim()))) ekle(hata, "anahtar", q.id, "yazılı cevap boş");
  else if (q.tur === "hata" && !(typeof q.a === "number" && q.o && q.a < q.o.length && q.duzelt)) ekle(hata, "anahtar", q.id, "yanlış parça ya da düzeltme yok");
  if (!q.tr) ekle(hata, "açıklama", q.id, "Türkçe açıklama yok"); if (!q.en) ekle(hata, "açıklama", q.id, "İngilizce açıklama yok");
  if (q.ders && !DERSLER.has(q.ders)) ekle(hata, "ders", q.id, "olmayan ders: " + q.ders);
  for (const k of q.k || []) { const alinti = duz(Array.isArray(k) ? k[1] : k), y = duz(govde(q)); if (y && !y.includes(alinti)) ekle(hata, "kanıt", q.id, "metinde geçmiyor: " + alinti.slice(0, 60)); }
  if (/^(according to|what|why|which|who|how|when|where|the (passage|text|writer|speaker|author)\b)/i.test(q.q) && /\b(the|this) (passage|text|writer|author|speaker|conversation|talk|lecture|notice)\b/i.test(q.q) && !q.metin && !q.ses && !q.pt && /\?$/.test(q.q) && !["ceviri", "tamamla", "yakin", "dizi", "kelime", "yapi"].includes(q.altTur) && !["ders", "dosya"].includes(q.kay)) ekle(hata, "metin", q.id, "sorunun metni yok");
  if (/\b(this|the) (chart|graph|diagram|map|picture|photo) (shows?|below|above)\b/i.test(q.q) && !govde(q).match(/chart|graph|diagram|map|picture|photo/i)) ekle(uyari, "görsel", q.id, "görsel isteyen soru: " + q.q.slice(0, 60));
}
for (const m of M) if (m.metin && ["okuma", "paket"].includes(m.kay) && !m.kaynak && !m.kur && !["cloze", "akis", "paragraf"].includes(m.altTur)) ekle(uyari, "kaynak", m.malz, "kaynağı da kurgu işareti de yok");
for (const g of oku("yazma.json").t) if (/\b(chart|graph|diagram|map|table)\b/i.test(g.q) && !g.g) ekle(hata, "görsel", "yazma:" + g.id, "görsel anlatan görevde görsel yok");

/* ---------- 2. yakın tekrarlar ---------- */
const golge = (s, n) => { const w = sozcukler(s), r = new Set(); for (let i = 0; i + n <= w.length; i++) r.add(w.slice(i, i + n).join(" ")); return r; };
function benzer(l, n, esik, sik = 6) {                                    // l: [[kimlik, metin, küme]]; aynı kümedekiler karşılaştırılmaz. sik: bundan çok yerde geçen söz dizisi yönerge kalıbıdır, sayılmaz
  const G = l.map((x) => golge(x[1], n)), dizin = new Map(), say = new Map(), out = [];
  G.forEach((g, i) => { for (const s of g) { const y = dizin.get(s); if (y) y.push(i); else dizin.set(s, [i]); } });
  for (const y of dizin.values()) if (y.length > 1 && y.length <= sik) for (let a = 0; a < y.length; a++) for (let b = a + 1; b < y.length; b++) { if (l[y[a]][2] === l[y[b]][2]) continue; const k = y[a] * 100000 + y[b]; say.set(k, (say.get(k) || 0) + 1); }
  for (const [k, s] of say) { const a = Math.floor(k / 100000), b = k % 100000, o = s / Math.min(G[a].size, G[b].size); if (o >= esik && s >= 3) out.push([l[a][0], l[b][0], o]); }
  return out.sort((x, y) => y[2] - x[2]);
}
const soruMetni = (q) => [q.q, q.pt || "", q.soz ? q.soz.flat().join(" ") : "", q.o && !q.sec ? q.o.join(" ") : "", q.yanit ? q.yanit[0] : ""].join(" ");
const ikizSoru = benzer(H.filter((q) => sozcukler(soruMetni(q)).length > 7).map((q) => [q.id, soruMetni(q), q.malz]), 4, 0.4);
const govdeler = new Map(); for (const q of H) { const ad = q.metinAd || q.malz, g = [...(q.metin || []), ...(q.ses || []).map((s) => s[1])].join(" "); if (sozcukler(g).length > 25 && !govdeler.has(ad)) govdeler.set(ad, g); }
const ikizMetin = benzer([...govdeler].map(([ad, g]) => [ad, g, ad]), 5, 0.04);
/* aynı konu: iki metnin ortak seyrek kelimeleri. Yalnız denemeyle karşılaşabilecek çiftler uyarılır: ortak içerik ya da aynı sınavın seti */
function ayniKonu(esik = 3.4) {
  const G = new Map(), ekleG = (ad, metin, q) => { if (!G.has(ad)) G.set(ad, { ad, deneme: q.kay === "deneme", sinav: q.sinav, k: new Set(sozcukler(metin).filter((w) => w.length > 3).map((w) => w.replace(/(ies|es|s|ed|ing)$/, ""))) }); };
  for (const [ad, g] of govdeler) if (sozcukler(g).length > 40) ekleG(ad, g, H.find((q) => (q.metinAd || q.malz) === ad));
  for (const q of H) if (q.pt && sozcukler(q.pt).length > 35) ekleG(q.id, q.pt, q);
  const l = [...G.values()], df = new Map(), out = []; for (const m of l) for (const w of m.k) df.set(w, (df.get(w) || 0) + 1);
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j]; if (a.deneme === b.deneme || (a.sinav && b.sinav && a.sinav !== b.sinav)) continue;
    let p = 0; for (const w of a.k) if (b.k.has(w) && df.get(w) <= 9) p += Math.log(l.length / df.get(w));
    const n = p / Math.sqrt(Math.min(a.k.size, b.k.size)); if (n >= esik) out.push([a.ad, b.ad, n]);
  }
  return out.sort((x, y) => y[2] - x[2]);
}
ayniKonu().forEach(([a, b, n]) => ekle(uyari, "aynı konu", a, `${b} denemesiyle aynı konu (${n.toFixed(1)})`));
ikizSoru.forEach(([a, b, o]) => ekle(uyari, "yakın soru", a, `${b} ile %${Math.round(o * 100)} ortak`)); ikizMetin.forEach(([a, b, o]) => ekle(uyari, "yakın metin", a, `${b} ile %${Math.round(o * 100)} ortak`));

/* ---------- 3. uzunluk ve harf dağılımı ---------- */
const kume = (q) => (q.kay === "deneme" ? q.malz : q.kay === "paket" ? q.sinav + " " + q.altTur : q.kay);
const olcu = new Map();
for (const q of H.filter((x) => MCQ(x) && !x.sec && !["akis", "baslik", "bilgi"].includes(x.altTur) && !x.par && x.altTur !== "Irrelevant sentence")) {
  const o = olcu.get(kume(q)) || { n: 0, uzun: 0, harf: {}, sik: 0 }, u = q.o.map((x) => x.length), en = Math.max(...u.filter((_, i) => i !== q.a));
  o.n++; o.sik = Math.max(o.sik, q.o.length); o.harf[q.a] = (o.harf[q.a] || 0) + 1; if (u[q.a] > en && u[q.a] > 20) o.uzun++; if (u[q.a] > en * 1.45 && u[q.a] - en > 14) ekle(uyari, "uzun doğru", q.id, `doğru ${u[q.a]}, öteki en uzun ${en} harf`); olcu.set(kume(q), o);
}

/* ---------- 4. anahtarsız çözüm kaydı ---------- */
const kayitYolu = path.join(BURASI, "kor/kayit.json"), KAYIT = fs.existsSync(kayitYolu) ? JSON.parse(fs.readFileSync(kayitYolu, "utf8")) : {};
const cozuldu = (q) => { const k = KAYIT[q.id]; return !!k && k[0] === iz(q); };
const sonGun = (l) => l.map((q) => (cozuldu(q) ? KAYIT[q.id][1] : "")).filter(Boolean).sort().pop() || "yok";

/* ---------- 5. rapor ---------- */
const yuzde = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "–"), say = (l, f) => l.filter(f).length, R = [];
const celdirici = (l) => { let n = 0, g = 0; for (const q of l) if (MCQ(q) && !q.sec) q.o.forEach((_, i) => { if (i !== q.a) { n++; if (q.x[i]) g++; } }); return yuzde(g, n); };
const satir = (ad, l, birim) => `| ${ad} | ${birim} | ${l.length} | ${yuzde(say(l, (q) => q.tr), l.length)} | ${yuzde(say(l, (q) => q.en), l.length)} | ${celdirici(l)} | ${yuzde(say(l, (q) => (q.metin || q.ses ? q.k : 0)), say(l, (q) => q.metin || q.ses))} | ${yuzde(say(l, cozuldu), l.length)} | ${sonGun(l)} |`;
const bas = (ad) => `| ${ad} | Birim | Soru | TR açıklama | EN açıklama | Yanlış şık gerekçesi | Metinden kanıt | Anahtarsız çözüldü | Son denetim |\n|---|---|---|---|---|---|---|---|---|`;
const grupla = (l, f) => { const m = new Map(); for (const x of l) { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m]; }, birim = (l) => new Set(l.map((q) => q.malz)).size;
R.push("# İçerik denetimi", "", "Bu dosyayı `node araclar/denetim.mjs` üretir; elle değiştirme. Sayılar depodaki gerçek sorulardan gelir. Denetim makineyle yapılır, insan editör onayı anlamına gelmez.", "",
  `Toplam **${H.length}** soru. ${hata.length} hata, ${uyari.length} uyarı.`, "", "\"Metinden kanıt\" yalnız metni ya da ses kaydı olan sorular için sayılır. \"Anahtarsız çözüldü\": soru, anahtar görülmeden yeniden çözüldü ve cevap anahtarla aynı çıktı.", "");
R.push("## Beceri ve düzey (bütün sınavlar için ortak içerik)", "", bas("Tür ve düzey"));
for (const kay of ["okuma", "ders", "dinleme", "dosya"]) { const l = H.filter((q) => q.kay === kay); for (const [lv, k] of grupla(l, (q) => q.lv).sort()) R.push(satir(`${{ okuma: "Okuma", ders: "Gramer ve teknik", dinleme: "Dinleme", dosya: "Kelime dosyası" }[kay]} ${lv}`, k, birim(k))); R.push(satir(`**${kay} toplam**`, l, birim(l))); }
R.push("", "## Sınav setleri (sınavın soru türüne göre)", "", bas("Sınav, tür, alan"));
for (const [ad, l] of grupla(H.filter((q) => q.kay === "paket"), (q) => [q.sinav, q.altTur, q.alan].filter(Boolean).join(" · "))) R.push(satir(ad, l, birim(l)));
R.push("", "## Tam denemeler", "", bas("Deneme"));
for (const [ad, l] of grupla(H.filter((q) => q.kay === "deneme"), (q) => q.malz)) R.push(satir(ad, l, 1));
const YZ = oku("yazma.json").t, yg = grupla(YZ, (g) => g.gr), KN = oku("bilgi.json").konusma;
R.push("", "## Yazma ve konuşma", "", `Yazma: ${YZ.length} görev (${yg.map(([g, l]) => g + " " + l.length).join(", ")}), ${say(YZ, (g) => g.S)} tanesinin örnek cevabı var.`, `Konuşma: ${KN.set} sınav seti, ${KN.soru} soru, ${KN.cumle} tekrar cümlesi, ${KN.sahne} karşılıklı konuşma sahnesi (${KN.soz} söz).`);
const alt = JSON.parse(fs.readFileSync(path.join(BURASI, "../content.json"), "utf8")), uyg = process.argv[2] ? await import(path.resolve(process.argv[2], "src/catalog.js")) : null;
const HAVUZ = { cloze: "CLOZE", restate: "RESTATE", oddout: "ODDOUT", dialogue: "DIALOGUE", paracomp: "PARACOMP", translate: "TRANSLATE", errorhunt: "ERRORHUNT", paraphrase: "PARAPHRASE", toeflint: "TOEFL_INTEGRATED", acloze: "ACLOZE", oddxray: "ODDXRAY", connector: "CONNECTOR", lexical: "LEXICAL", syntax: "SYNTAX", vocab: "VOCAB" };
if (uyg) R.push("", "## Hızlı alıştırma havuzları (eski modüller)", "", "| Havuz | Kayıt |", "|---|---|", ...Object.entries(HAVUZ).map(([k, ad]) => `| ${k} | ${new Set([...(uyg[ad] || []), ...(alt[k] || [])].map((x) => x.id)).size} |`));
R.push("", "## Doğru şıkkın uzunluğu ve harfi", "", "Rastgele yazılmış dört şıklı bir sette doğru şık soruların dörtte birinde en uzundur.", "", "| Küme | Soru | Doğru şık en uzun | A / B / C / D / E |", "|---|---|---|---|", ...[...olcu].map(([k, o]) => `| ${k} | ${o.n} | ${yuzde(o.uzun, o.n)} | ${[0, 1, 2, 3, 4].slice(0, Math.min(5, o.sik)).map((i) => o.harf[i] || 0).join(" / ")} |`));
const dok = (l) => grupla(l, (x) => x[0]).map(([t, k]) => `### ${t} (${k.length})\n\n${k.slice(0, 60).map(([, id, ne]) => `- \`${id}\` ${ne}`).join("\n")}${k.length > 60 ? `\n- … ve ${k.length - 60} tane daha` : ""}`).join("\n\n");
R.push("", "## Hatalar", "", hata.length ? dok(hata) : "Yok.", "", "## Uyarılar", "", uyari.length ? dok(uyari) : "Yok.");
fs.writeFileSync(path.join(BURASI, "DENETIM.md"), R.join("\n") + "\n");
const ozet = (l) => grupla(l, (x) => x[0]).map(([t, k]) => `${t} ${k.length}`).join(", ") || "yok";
console.log(`${H.length} soru · hata: ${ozet(hata)} · uyarı: ${ozet(uyari)} · anahtarsız çözülen ${say(H, cozuldu)}`);
if (process.argv.includes("--ayrinti")) for (const [t, id, ne] of [...hata, ...uyari]) console.log(t, "|", id, "|", ne);
process.exitCode = hata.length ? 1 : 0;
