/* İçerik metinlerinin ortak ayrıştırıcısı.
   Yazım biçimi README.md'de anlatılır: her satırın başındaki işaret satırın görevini söyler, alanlar " | " ile ayrılır.
   Burada yalnız metin → veri çevrilir; dosyaları derle.mjs yazar, sayımı denetim.mjs yapar. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BURASI = path.dirname(fileURLToPath(import.meta.url));
export const KAYNAK = path.join(BURASI, "../../kaynak/");
export const DUZEY = ["A1", "A2", "B1", "B2", "C1", "C2"];

/* ölçülen alt beceriler: [Türkçe ad, İngilizce ad, ilgili ders] */
export const BECERI = {
  "ana-fikir": ["Ana fikir", "Main idea", "bc_anafikir"], ayrinti: ["Ayrıntı bulma", "Finding detail", "bc_kapsam"], cikarim: ["Çıkarım", "Inference", "bc_cikarim"], tutum: ["Yazarın görüşü", "Writer's view", "bc_ynng"],
  kesinlik: ["Kesinlik derecesi", "Degree of certainty", "bc_kesinlik"], verilmemis: ["Verilmemiş bilgi", "Not given", "bc_tfng"], gonderim: ["Zamir ve gönderim", "Reference", "bc_gonderim"], "kelime-baglam": ["Bağlamda kelime", "Vocabulary in context", "bc_kelime"],
  yapi: ["Metnin kuruluşu", "Text organisation", "bc_uzun"], "neden-sonuc": ["Neden ve sonuç", "Cause and effect", "bc_neden"], karsilastirma: ["Karşılaştırma ve sayı", "Comparison and numbers", "bc_sayi"], amac: ["Amaç", "Purpose", "bc_anafikir"], esanlam: ["Başka sözle anlatım", "Paraphrase", "bc_esanlam"],
  sira: ["Olayların sırası", "Sequence", "gr_x2_perfect_tenses"], konusan: ["Konuşanın niyeti", "Speaker's intention", "bc_cikarim"], "sayi-ad": ["Sayı, saat, ad yakalama", "Numbers, times, names", "bc_sayi"],
  esdizim: ["Eşdizim", "Collocation", "gr_x6_collocations"], sozcuk: ["Sözcük ailesi", "Word family", "ds_a2_adverbs_adjectives"], karisan: ["Karıştırılan kelimeler", "Confusable words", "bc_kelime"], kullanim: ["Kelimenin kalıbı", "Word patterns", "ds_b2_prepositions_verbs"],
};
export const KONU = {
  gunluk: ["Günlük hayat", "Daily life"], egitim: ["Eğitim ve kampüs", "Education and campus"], doga: ["Doğa ve çevre", "Nature and environment"], bilim: ["Bilim", "Science"], saglik: ["Sağlık", "Health"], teknoloji: ["Teknoloji", "Technology"],
  tarih: ["Tarih ve arkeoloji", "History and archaeology"], toplum: ["Toplum ve ekonomi", "Society and economy"], sanat: ["Sanat ve mimari", "Art and architecture"], dil: ["Dilbilim", "Language"], psikoloji: ["Psikoloji", "Psychology"], mitoloji: ["Mitoloji", "Mythology"], uzay: ["Yer ve uzay", "Earth and space"], is: ["İş hayatı", "Work"],
};

export const karma = (s) => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function rastgele(tohum) { let a = karma(tohum); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function karistir(l, tohum) { const r = rastgele(tohum), a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const kelimeSay = (s) => (s.match(/[A-Za-zÀ-ÿ0-9]+(?:['’.,-][A-Za-zÀ-ÿ0-9]+)*/g) || []).length;
export const duz = (s) => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9çğıöşü' ]+/g, " ").replace(/\s+/g, " ").trim();
const bol = (s) => s.split(" | ").map((x) => x.trim());

export class Hata extends Error {}
export function dosyalar(klasor) {
  const k = path.join(BURASI, klasor); if (!fs.existsSync(k)) return [];
  return fs.readdirSync(k).filter((f) => f.endsWith(".txt")).sort().map((f) => ({ ad: klasor + "/" + f, metin: fs.readFileSync(path.join(k, f), "utf8") }));
}
/* metni bloklara ayır: { ust: başlık alanları, l: [{ i: işaret, v: değer, no: satır no }] } */
export function bloklar({ ad, metin }) {
  const out = []; let b = null;
  metin.split("\n").forEach((ham, j) => {
    const s = ham.trimEnd(); if (!s.trim() || s.startsWith("//")) return;
    const m = /^(@@|@=|##|#[123]|!!|==|\?\d*|[%PDWTMORGSNphqrsenikxcbdwvagyoz]|[*\-+=!]|\d)(?: (.*))?$/.exec(s);
    if (!m) throw new Hata(`${ad}:${j + 1} anlaşılmayan satır: ${s.slice(0, 70)}`);
    if (m[1] === "@@" || m[1] === "@=") { b = { tur: m[1], ust: bol(m[2] || ""), l: [], yer: `${ad}:${j + 1}` }; out.push(b); return; }
    if (!b) throw new Hata(`${ad}:${j + 1} başlıktan önce satır var`);
    b.l.push({ i: m[1], v: (m[2] || "").trim(), no: `${ad}:${j + 1}` });
  });
  return out;
}

/* ---------- soru ----------
   ? tür beceri | soru metni       tür: mcq, mcq! (şık sırası sabit), tfng, ynng, fill, dizi, hata, par (hangi paragraf) */
const TUR = ["mcq", "tfng", "ynng", "fill", "dizi", "hata", "par", "sec"];   // sec: ortak listeden (O satırı) seçme, cevap sıra numarası
export function sorular(satirlar, { id, ps = null, beceri = null, nerede = "p", liste = null }) {
  const out = []; let s = null;
  for (const { i, v, no } of satirlar) {
    if (i === "?") {
      const k = v.indexOf(" | "), bas = (k < 0 ? v : v.slice(0, k)).split(" ").filter(Boolean), q = k < 0 ? "" : v.slice(k + 3).trim();
      const tur = bas[0].replace("!", ""); if (!TUR.includes(tur)) throw new Hata(`${no} bilinmeyen soru türü: ${bas[0]}`);
      s = { tur, sabit: bas[0].endsWith("!"), b: bas[1] || beceri, q, no, op: [], x: {}, a: null }; out.push(s); continue;
    }
    if (!s) throw new Hata(`${no} sorudan önce ${i} satırı`);
    if (i === "*" || i === "-") { const [t, tr, en] = bol(v); s.op.push({ t, dogru: i === "*", tr, en }); }
    else if (i === "=") s.a = v; else if (i === "+") s.ek = v.split(/\s*;\s*/);
    else if (i === "x") { const [h, tr, en] = bol(v); if (!tr) throw new Hata(`${no} x satırı "seçenek | neden | why" olmalı`); s.x[h] = en ? [tr, en] : [tr]; }
    else if (i === "k") s.k = v.split(" // ").map((z) => z.trim()); else if (i === "e") s.e = v; else if (i === "n") s.n = v;
    else if (i === "p") s.pt = (s.pt ? s.pt + "\n" : "") + v;             // sorunun kendi kısa metni
    else if (i === "a") s.ses = bol(v);                                    // duyulan söz: a ses | cümle (metin cevaptan sonra görünür)
    else if (i === "i") s.i = bol(v); else if (i === "b") s.b = v; else if (i === "d") s.ders = v; else if (i === "v") s.m = +v;
    else throw new Hata(`${no} soruda beklenmeyen işaret: ${i}`);
  }
  return out.map((s, j) => soruKur(s, id + "." + (j + 1), j, id, ps, nerede, liste));
}
/* doğru şıkkın yeri: her dörtlüde (beşlide) her harf bir kez; bloğun sonuna soru eklenince öncekiler oynamaz */
const yerSec = (blok, j, n) => karistir([...Array(n).keys()], blok + ":" + Math.floor(j / n))[j % n];
function soruKur(s, id, j, blok, ps, nerede, liste) {
  const hata = (m) => { throw new Hata(`${s.no} ${m}`); }, q = { tur: s.tur, b: s.b || undefined, q: s.q.replace(/\\n/g, "\n") };
  if (s.pt) q.pt = s.pt;
  if (s.ses) { if (s.ses.length !== 2 || !["f1", "m1", "m2"].includes(s.ses[0])) hata('ses satırı "a f1 | cümle" olmalı'); q.ses = s.ses; }
  if (!s.e) hata("Türkçe açıklama (e) yok"); if (!s.n) hata("İngilizce açıklama (n) yok");
  if (s.tur === "mcq") {
    const d = s.op.filter((x) => x.dogru); if (d.length !== 1) hata("tek doğru şık olmalı"); if (s.op.length < 3) hata("en az üç şık");
    let l = s.op; if (!s.sabit) { const y = karistir(s.op.filter((x) => !x.dogru), id); y.splice(yerSec(blok, j, s.op.length), 0, d[0]); l = y; }
    q.o = l.map((x) => x.t); q.a = l.indexOf(d[0]); if (new Set(q.o.map(duz)).size !== q.o.length && !s.sabit) hata("aynı şık iki kez");
    const x = {}; l.forEach((o, k) => { if (!o.dogru && o.tr) x[k] = o.en ? [o.tr, o.en] : [o.tr]; }); if (Object.keys(x).length) q.x = x;
  } else if (s.tur === "tfng" || s.tur === "ynng") {
    const iz = s.tur === "tfng" ? ["T", "F", "NG"] : ["Y", "N", "NG"]; if (!iz.includes(s.a)) hata("cevap " + iz.join("/") + " olmalı"); q.a = s.a;
    for (const h of Object.keys(s.x)) if (!iz.includes(h) || h === s.a) hata("x satırı yanlış bir şıkkı açıklamalı"); if (Object.keys(s.x).length) q.x = s.x;
  } else if (s.tur === "fill") {
    if (!s.a) hata("cevap yok"); q.a = s.a.split(" / ").map((x) => x.trim()); if (!s.q.includes("____")) hata("boşluk (____) yok");
    const x = {}; for (const h of Object.keys(s.x)) { if (q.a.some((c) => c.toLowerCase() === h.toLowerCase())) hata("x satırı doğru cevabı açıklıyor"); x[h.toLowerCase()] = s.x[h]; } if (Object.keys(x).length) q.x = x;   // beklenen yanlış yazımlar
  } else if (s.tur === "dizi") {
    if (!s.a) hata("cümle yok"); const hepsi = s.a.split(" // ").map((x) => x.trim()), parca = hepsi[0].includes(" / ") ? hepsi[0].split(" / ") : hepsi[0].split(" ");
    q.a = hepsi.map((x) => x.replace(/ \/ /g, " ")); const o = [...parca.map((x, k) => (k === parca.length - 1 ? x.replace(/[.?!]$/, "") : x)), ...(s.ek || [])];
    q.o = karistir(o, id); if (q.o.join(" ") === o.join(" ")) q.o = karistir(o, id + "x"); q.sn = /[.?!]$/.exec(hepsi[0]) ? hepsi[0].slice(-1) : "";
  } else if (s.tur === "hata") {
    const o = [...s.q.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]), [n, d] = bol(s.a || ""); if (o.length < 3 || !(+n >= 1 && +n <= o.length) || !d) hata("hata sorusu: en az üç [parça], '= sıra | düzeltme'");
    q.o = o; q.a = +n - 1; q.d = d;
  } else if (s.tur === "sec") {
    if (!liste || liste.length < 3) hata("ortak liste (O satırı) yok"); q.tur = "mcq"; q.o = liste; q.a = +s.a - 1; if (!(q.a >= 0 && q.a < liste.length)) hata("liste sırası hatalı");
    const x = {}; for (const h of Object.keys(s.x)) { if (!(+h >= 1 && +h <= liste.length) || +h - 1 === q.a) hata("x satırı yanlış bir seçeneği açıklamalı"); x[+h - 1] = s.x[h]; } if (Object.keys(x).length) q.x = x;
  } else if (s.tur === "par") {
    if (!ps || ps.length < 3) hata("paragraf sorusu için en az üç paragraf"); q.tur = "mcq"; q.par = 1; q.o = ps.map((_, k) => String.fromCharCode(65 + k)); q.a = s.a.charCodeAt(0) - 65; if (!(q.a >= 0 && q.a < ps.length)) hata("paragraf harfi hatalı");
    const x = {}; for (const h of Object.keys(s.x)) x[h.charCodeAt(0) - 65] = s.x[h]; if (Object.keys(x).length) q.x = x;
  }
  if (s.k) q.k = s.k.map((t) => { if (s.pt && s.pt.includes(t)) return [-1, t]; if (!ps) { if (s.pt || nerede === "paket") hata(`kanıt metinde yok: "${t.slice(0, 60)}"`); return [-1, t]; } const y = ps.map((p, k) => (p.includes(t) ? k : -1)).filter((k) => k >= 0); if (!y.length) hata(`kanıt metinde yok: "${t.slice(0, 60)}"`); return [y[0], t]; });
  q.e = s.e; q.n = s.n; if (s.i) q.i = s.i; if (s.ders) q.ds = s.ders; if (s.m != null) q.m = s.m;
  if (!q.b) delete q.b; else if (!BECERI[q.b] && nerede === "p") hata("bilinmeyen beceri: " + q.b);
  return q;
}
export const sozluk = (v) => v.split(/\s*;\s*/).filter(Boolean).map((x) => { const k = x.indexOf("="); if (k < 1) throw new Hata("sözlükçe satırı: " + x); return [x.slice(0, k).trim(), x.slice(k + 1).trim()]; });
export { bol };
