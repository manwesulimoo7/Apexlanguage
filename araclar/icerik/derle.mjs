/* İçerik metinlerini uygulamanın okuduğu JSON dosyalarına çevirir.
   Çalıştır: node araclar/icerik/derle.mjs   (sonra node araclar/surum.mjs) */
import fs from "node:fs";
import path from "node:path";
import { karistir, KAYNAK, DUZEY, KONU, BECERI, bloklar, bol, dosyalar, duz, sorular, sozluk, kelimeSay, Hata } from "./ortak.mjs";
import { kopru } from "./kopru.mjs";
import { konusma } from "./konusma.mjs";

const hatalar = [], dene = (f) => { try { return f(); } catch (e) { if (!(e instanceof Hata)) throw e; hatalar.push(e.message); return null; } };
const yaz = (f, o) => { const p = path.join(KAYNAK, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o)); };
const alt = (l, ...i) => l.filter((x) => i.includes(x.i)), tek = (l, i) => { const x = l.find((y) => y.i === i); return x ? x.v : undefined; };
const soruBol = (l) => { const k = l.findIndex((x) => x.i === "?"); return k < 0 ? [l, []] : [l.slice(0, k), l.slice(k)]; };
const kaynakSatir = (l) => alt(l, "%").map((x) => bol(x.v)), json = (f) => JSON.parse(fs.readFileSync(path.join(KAYNAK, f), "utf8"));
const kimlikler = new Set(), kimlik = (id, yer) => { if (kimlikler.has(id)) throw new Hata(`${yer} yinelenen kimlik: ${id}`); kimlikler.add(id); };
const grupla = (l, k) => l.reduce((o, x) => { (o[k(x)] = o[k(x)] || []).push(x); return o; }, {});

/* ---------- okuma: @@ id | düzey | konu | k (kurgu) ya da g (gerçek) | Title | Başlık | sınavlar ---------- */
function okuma() {
  const out = [], eski = json("../content.json").articles;
  for (const d of dosyalar("okuma")) for (const b of dene(() => bloklar(d)) || []) dene(() => {
    const [bas, son] = soruBol(b.l);
    if (b.tur === "@=") {                                                        // eski parça: metin ve şıklar content.json'dan, açıklamalar buradan
      const [id, konu, kur, tr, sinav] = b.ust, e = eski.find((x) => x.id === id) || cekirdek(id); if (!e) throw new Hata(`${b.yer} eski parça yok: ${id}`);
      kimlik(id, b.yer); const p = e.body.split(/\n\s*\n/), s = []; let i = null; const ek = [];
      for (const x of b.l) { const m = /^\?(\d+)$/.exec(x.i); if (m) { i = { j: +m[1] - 1, l: [], b: x.v, no: x.no }; ek.push(i); } else if (x.i === "?") i = "yeni"; else if (i && i !== "yeni") i.l.push(x); }
      e.items.forEach((q, j) => { const z = ek.find((x) => x.j === j); if (!z) throw new Hata(`${b.yer} ${id} soru ${j + 1} zenginleştirilmemiş`); s.push(eskiSoru(q, z, p)); });
      out.push({ id, lv: e.lv, konu, kur: kur === "k" ? 1 : 0, ad: e.title, tr, sinav: sinav ? sinav.split(",") : [], kaynak: kaynakSatir(bas), p, w: sozluk(tek(bas, "W") || ""), s: [...s, ...sorular(son, { id: id + ".y", ps: p })] }); return;
    }
    const [id, lv, konu, kur, ad, tr, sinav] = b.ust; kimlik(id, b.yer);
    if (!DUZEY.includes(lv)) throw new Hata(`${b.yer} düzey: ${lv}`); if (!KONU[konu]) throw new Hata(`${b.yer} konu: ${konu}`); if (!["k", "g"].includes(kur) || !ad || !tr) throw new Hata(`${b.yer} başlık eksik`);
    const p = alt(bas, "P").map((x) => x.v), s = sorular(son, { id, ps: p }), kay = kaynakSatir(bas);
    if (!p.length || s.length < 3) throw new Hata(`${b.yer} ${id}: metin ya da soru eksik`); if (kur === "g" && !kay.length) throw new Hata(`${b.yer} ${id}: gerçek konulu metinde kaynak (%) yok`);
    const w = sozluk(tek(bas, "W") || ""); for (const [k] of w) if (!p.join(" ").toLowerCase().includes(k.toLowerCase())) throw new Hata(`${b.yer} sözlükçe kelimesi metinde yok: ${k}`);
    out.push({ id, lv, konu, kur: kur === "k" ? 1 : 0, ad, tr, sinav: sinav ? sinav.split(",") : [], kaynak: kay, p, w, s });
  });
  for (const x of out) if (!x.kaynak.length) delete x.kaynak;
  const g = grupla(out, (x) => x.lv); for (const lv of DUZEY) if (g[lv]) yaz(`okuma/${lv.toLowerCase()}.json`, { m: g[lv] });
  yaz("okuma/dizin.json", { d: out.sort((a, b) => DUZEY.indexOf(a.lv) - DUZEY.indexOf(b.lv)).map((x) => ({ id: x.id, lv: x.lv, konu: x.konu, ad: x.ad, tr: x.tr, n: kelimeSay(x.p.join(" ")), q: x.s.length, b: x.s.map((s) => s.b), sinav: x.sinav })) });
  return out;
}
let cekirdekler = null;
const cekirdek = (id) => (cekirdekler || (cekirdekler = json("../araclar/icerik/cekirdek.json"))).okuma.find((x) => x.id === id);
function eskiSoru(q, z, ps) {
  const o = { tur: "mcq", b: z.b, q: q.q, o: q.opts, a: q.ans, e: q.tr, n: q.en }, x = {};
  for (const { i, v, no } of z.l) {
    if (i === "x") { const [h, tr, en] = bol(v), k = h.charCodeAt(0) - 65; if (k === q.ans || !(k >= 0 && k < q.opts.length)) throw new Hata(`${no} x satırı yanlış bir şıkkı açıklamalı`); x[k] = en ? [tr, en] : [tr]; }
    else if (i === "k") o.k = v.split(" // ").map((t) => { const y = ps.findIndex((p) => p.includes(t)); if (y < 0) throw new Hata(`${no} kanıt metinde yok: ${t.slice(0, 60)}`); return [y, t]; });
    else if (i === "e") o.e = v; else if (i === "n") o.n = v; else if (i === "i") o.i = bol(v);
  }
  if (!o.e || !o.n) throw new Hata(`${z.no} açıklama eksik`); if (!BECERI[o.b]) throw new Hata(`${z.no} bilinmeyen beceri: ${o.b}`);
  if (Object.keys(x).length) o.x = x; return o;
}

/* ---------- dinleme: @@ id | düzey | konu | aksan | Title | Başlık | sınavlar | tip ----------
   S konuşan=ses; …   D Konuşan: söz   y yönerge (TR | EN)   O ortak seçenek listesi (sec soruları)   G plan (JSON)   % kaynak
   Eski parça (@=): metin content.json'dan gelir, konuşan adları S satırından sırayla dağıtılır. */
const TIP = ["konusma", "duyuru", "ders", "mesaj", "radyo"], SES = ["f1", "f2", "m1", "m2"];
const cumleBol = (t) => t.match(/(?:[^.!?]|[.!?](?=\S)|\b(?:Mr|Mrs|Ms|Dr|St|Prof|No|vs|a\.m|p\.m)\.(?=\s))+[.!?]*\s*/g).map((x) => x.trim()).filter(Boolean);
/* uzun tek konuşmayı satırlara böl: satır 1–2 cümle; kanıt alıntısı iki satıra düşüyorsa satırlar birleşir */
function satirla(t, kanit) {
  const l = []; for (const c of cumleBol(t)) { const y = l.at(-1); if (y && kelimeSay(y) + kelimeSay(c) <= 22) l[l.length - 1] = y + " " + c; else l.push(c); }
  for (const k of kanit) for (let i = 0; !l.some((x) => x.includes(k)) && i + 1 < l.length; i++) for (let n = 2; n <= 4 && i + n <= l.length; n++) if (l.slice(i, i + n).join(" ").includes(k)) { l.splice(i, n, l.slice(i, i + n).join(" ")); break; }
  return l;
}
function konusanlar(v, yer) { const m = sozluk(v || ""); for (const [, s] of m) if (!SES.includes(s)) throw new Hata(`${yer} bilinmeyen ses: ${s}`); return m; }
/* boşluk doldurmada cevap konuşmada gerçekten duyulmalı; hesap ya da çıkarım isteyen soru "cikarim" becerisiyle yazılır */
function duyulur(s, ses, yer) {
  const T = " " + duz(ses.map((x) => x[1]).join(" ")) + " ";
  for (const q of s) if (q.tur === "fill" && q.b !== "cikarim" && !q.a.some((a) => T.includes(" " + duz(a) + " "))) throw new Hata(`${yer} cevap konuşmada geçmiyor: ${q.a[0]}`);
}
/* görev biçimleri: raf süzgeci ve sınav eşleştirmesi */
const gorevler = (x) => [x.g ? "harita" : null, x.o && !x.g ? "esle" : null, x.s.filter((q) => q.tur === "fill").length >= 3 ? "not" : null, x.s.filter((q) => q.tur === "mcq" && !(x.o && q.o === x.o)).length >= 2 ? "secme" : null].filter(Boolean);
function dinleme() {
  const out = [], eski = json("../content.json").listening;
  for (const d of dosyalar("dinleme")) for (const b of dene(() => bloklar(d)) || []) dene(() => {
    const [bas, son] = soruBol(b.l), kim = konusanlar(tek(bas, "S"), b.yer), w = sozluk(tek(bas, "W") || ""), kay = kaynakSatir(bas);
    if (!kim.length) throw new Hata(`${b.yer} konuşan (S satırı) yok`);
    if (b.tur === "@=") {
      const [id, konu, tr, sinav, tip, duzelt] = b.ust, e = eski.find((x) => x.id === id) || (cekirdek(""), cekirdekler).dinleme.find((x) => x.id === id); if (!e) throw new Hata(`${b.yer} eski dinleme yok: ${id}`);
      if (!KONU[konu] || !TIP.includes(tip)) throw new Hata(`${b.yer} başlık hatalı`);
      kimlik(id, b.yer); const parca = e.script.split(" — ").map((x) => x.trim()), ikili = parca.length >= 3, ek = []; let i = null;
      for (const x of b.l) { const m = /^\?(\d+)$/.exec(x.i); if (m) { i = { j: +m[1] - 1, l: [], b: x.v, no: x.no }; ek.push(i); } else if (x.i === "?") i = "yeni"; else if (i && i !== "yeni") i.l.push(x); }
      const alinti = ek.flatMap((z) => alt(z.l, "k").flatMap((x) => x.v.split(" // "))), p = ikili ? parca : satirla(e.script, alinti), s = [];
      if (ikili && kim.length !== 2) throw new Hata(`${b.yer} iki konuşan bekleniyor`);
      e.items.forEach((q, j) => { const z = ek.find((x) => x.j === j); if (!z) throw new Hata(`${b.yer} ${id} soru ${j + 1} zenginleştirilmemiş`); s.push(eskiSoru(q, z, p)); });
      out.push({ id, lv: duzelt || e.lv, konu, aks: e.accent, tip, ad: e.title, tr, sinav: sinav ? sinav.split(",") : [], kim: Object.fromEntries(kim), ses: p.map((x, k) => [kim[ikili ? k % 2 : 0][0], x]), w, kur: 1, s: [...s, ...sorular(son, { id: id + ".y", ps: p })] }); return;
    }
    const [id, lv, konu, aks, ad, tr, sinav, tip] = b.ust; kimlik(id, b.yer); if (!DUZEY.includes(lv) || !KONU[konu] || !["en-GB", "en-US"].includes(aks) || !tr || !TIP.includes(tip)) throw new Hata(`${b.yer} başlık hatalı`);
    const ses = alt(bas, "D").map((x) => { const k = x.v.indexOf(": "); if (k < 1) throw new Hata(`${x.no} "Konuşan: söz" bekleniyor`); return [x.v.slice(0, k), x.v.slice(k + 2)]; }), p = ses.map((x) => x[1]), T = p.join(" ").toLowerCase();
    for (const [a] of ses) if (!kim.some((x) => x[0] === a)) throw new Hata(`${b.yer} sesi belirtilmemiş konuşan: ${a}`); for (const [a] of kim) if (!ses.some((x) => x[0] === a)) throw new Hata(`${b.yer} konuşmayan kişi: ${a}`);
    for (const [k] of w) if (!T.includes(k.toLowerCase())) throw new Hata(`${b.yer} sözlükçe kelimesi konuşmada yok: ${k}`);
    const O = tek(bas, "O"), liste = O ? O.split(/\s*;\s*/) : null, G = tek(bas, "G"), y = tek(bas, "y"), s = sorular(son, { id, ps: p, liste }); if (!ses.length || s.length < 5) throw new Hata(`${b.yer} ${id}: ses metni ya da soru eksik`); duyulur(s, ses, b.yer);
    const o = { id, lv, konu, aks, tip, ad, tr, sinav: sinav ? sinav.split(",") : [], kim: Object.fromEntries(kim), ses, w, s };
    if (y) { o.y = bol(y); if (o.y.length !== 2) throw new Hata(`${b.yer} yönerge iki dilde olmalı`); } if (liste) { const l = liste.map((x) => x.replace(/^[A-J] – /, "")); o.o = l; for (const q of s) if (q.o === liste) { q.o = l; q.hf = 1; } }   // hf: kâğıtta yalnız harf düğmeleri, liste bir kez üstte
    if (G) { o.g = JSON.parse(G); if (!o.g.o || !o.g.n || o.g.n.length !== liste.length) throw new Hata(`${b.yer} plandaki harfler listeyle aynı olmalı`); }
    if (kay.length) o.kaynak = kay; else o.kur = 1;
    out.push(o);
  });
  if (!out.length) return out;
  const g = grupla(out, (x) => x.lv); for (const lv of DUZEY) if (g[lv]) yaz(`dinleme/${lv.toLowerCase()}.json`, { m: g[lv] });
  yaz("dinleme/dizin.json", { d: out.sort((a, b) => DUZEY.indexOf(a.lv) - DUZEY.indexOf(b.lv)).map((x) => ({ id: x.id, lv: x.lv, konu: x.konu, aks: x.aks, tip: x.tip, ad: x.ad, tr: x.tr, n: kelimeSay(x.ses.map((y) => y[1]).join(" ")), q: x.s.length, b: x.s.map((s) => s.b), gv: gorevler(x), kisi: Object.keys(x.kim).length, sinav: x.sinav })) });
  return out;
}

/* ---------- ders: @@ id | düzey | Title | Başlık | eski:id,id | bec:beceri (soru tekniği dersiyse) ---------- */
function ders() {
  const out = [];
  for (const d of dosyalar("ders")) for (const b of dene(() => bloklar(d)) || []) dene(() => {
    const [id, lv, ad, tr, ...diger] = b.ust, alan = (k) => (diger.find((x) => x.startsWith(k + ":")) || "").slice(k.length + 1); kimlik(id, b.yer); if (!DUZEY.includes(lv) || !tr) throw new Hata(`${b.yer} başlık hatalı`);
    const bec = alan("bec"); if (bec && !BECERI[bec]) throw new Hata(`${b.yer} bilinmeyen beceri: ${bec}`);
    const D = { id, lv, ad, tr, eski: alan("eski") ? alan("eski").split(",") : [], ...(bec ? { bec } : {}), h: null, bol: [], tuz: [], ornek: null, s1: [], s2: [], s3: [] };
    let bo = null, evre = 0; const ev = { 1: [], 2: [], 3: [] }; let m3 = [];
    for (const x of b.l) {
      const { i, v, no } = x;
      if (/^#[123]$/.test(i)) { evre = +i[1]; continue; }
      if (i === "%") { (D.kaynak = D.kaynak || []).push(bol(v)); continue; }
      if (evre && i === "M") { m3.push(v); continue; } if (evre && i === "s") { D.sinav = bol(v); continue; }
      if (evre) { ev[evre].push(x); continue; }
      if (i === "h") D.h = bol(v);
      else if (i === "##") { bo = { b: bol(v), o: [] }; D.bol.push(bo); }
      else if (i === "p") { bo.p = bo.p ? bo.p + "\n" + v : v; } else if (i === "q") { bo.q = bo.q ? bo.q + "\n" + v : v; }
      else if (i === "T") { bo.t = { h: bol(v), r: [] }; } else if (i === "r") bo.t.r.push(bol(v));
      else if (i === "+") { const k = v.lastIndexOf(" = "); if (k < 1) throw new Hata(`${no} örnek "English = Türkçe" olmalı`); bo.o.push([v.slice(0, k).trim(), v.slice(k + 3).trim()]); }
      else if (i === "!!") { const [y, ne, ni] = bol(v), k = y.split(" => "); if (k.length !== 2 || !ni) throw new Hata(`${no} tuzak "yanlış => doğru | neden | why" olmalı`); D.tuz.push([k[0].trim(), k[1].trim(), ne, ni]); }
      else if (i === "==") D.ornek = { q: v, a: [], c: "" }; else if (/^\d$/.test(i)) D.ornek.a.push(bol(v)); else if (i === "c") D.ornek.c = v;
      else throw new Hata(`${no} derste beklenmeyen işaret: ${i}`);
    }
    for (const n of [1, 2, 3]) D["s" + n] = sorular(ev[n], { id: id + ".s" + n, beceri: id, nerede: "ders", ps: n === 3 && m3.length ? m3 : null }); if (m3.length) D.m3 = m3;
    const eksik = [["hedef", D.h && D.h.length === 2], ["bölüm", D.bol.length >= 2 && D.bol.every((x) => x.p && x.q && x.b.length === 2)], ["örnek cümle", D.bol.reduce((a, x) => a + x.o.length, 0) >= 5], ["tuzak", D.tuz.length >= 2], ["çözümlü örnek", D.ornek && D.ornek.a.length >= 2 && D.ornek.c], ["birlikte", D.s1.length >= 2 && D.s1.every((q) => q.i)], ["kendin", D.s2.length >= 5], ["yeni bağlam", D.s3.length >= 2 && D.m3]].filter((x) => !x[1]).map((x) => x[0]);
    if (eksik.length) throw new Hata(`${b.yer} ${id}: eksik ${eksik.join(", ")}`);
    for (const k of ["s1", "s2", "s3"]) for (const q of D[k]) delete q.b;
    out.push(D);
  });
  if (!out.length) return out;
  const g = grupla(out, (x) => x.lv); for (const lv of DUZEY) if (g[lv]) yaz(`ders/${lv.toLowerCase()}.json`, { d: g[lv] });
  yaz("ders/dizin.json", { d: DUZEY.flatMap((lv) => (g[lv] || []).map((x) => ({ id: x.id, lv, ad: x.ad, tr: x.tr, eski: x.eski, ...(x.bec ? { bec: x.bec } : {}), q: x.s1.length + x.s2.length + x.s3.length }))) });
  return out;
}

/* **koyu** yazılan yerler metinden ayrılır: [paragraf, baş, son] */
function koyu(v, i, kal) { let o = ""; v.split("**").forEach((x, k) => { if (k % 2) kal.push([i, o.length, o.length + x.length]); o += x; }); return o; }

/* ---------- paket: @@ sinav-tur[_alan]-NN | SINAV | tür | düzey | alan ya da genel | biçim sürümü ---------- */
function paket() {
  const out = [];
  for (const d of dosyalar("paket")) for (const b of dene(() => bloklar(d)) || []) dene(() => {
    const [id, sinav, tur, lv, alan, surum] = b.ust; kimlik(id, b.yer); if (!DUZEY.includes(lv) || !surum) throw new Hata(`${b.yer} başlık hatalı`);
    const on = sinav.toLowerCase() + "-" + tur + (alan === "genel" ? "" : "_" + alan) + "-"; if (!id.startsWith(on)) throw new Hata(`${b.yer} kimlik ${on} ile başlamalı: ${id}`);
    const [bas, son] = soruBol(b.l), kal = [], p = alt(bas, "P").map((x, i) => koyu(x.v, i, kal)), liste = tek(bas, "O"), s = sorular(son, { id, ps: p.length ? p : null, nerede: "paket", liste: liste ? liste.split(/\s*;\s*/) : null }), bes = sinav === "YDS" || sinav === "YOKDIL";
    for (const q of s) { if (bes && q.tur === "mcq" && q.o.length !== 5) throw new Hata(`${b.yer} beş şık olmalı: ${q.q.slice(0, 50)}`); if (q.tur === "mcq" && !liste && !q.par && Object.keys(q.x || {}).length !== q.o.length - 1) throw new Hata(`${b.yer} her yanlış şıkkın gerekçesi olmalı: ${q.q.slice(0, 50)}`); }
    const o = { id, sinav, tur, lv, alan: alan === "genel" ? undefined : alan, surum, s }; if (p.length) o.p = p; if (kal.length) o.kal = kal; if (tur === "baslik" || tur === "bilgi") o.harf = 1; const y = tek(bas, "h"); if (y) o.y = bol(y); const w = tek(bas, "W"); if (w) o.w = sozluk(w);
    const kay = kaynakSatir(bas).filter(([k]) => k !== "kurgu"); if (kay.length) o.kaynak = kay; else if (p.length) o.kur = 1;
    for (const [k] of o.w || []) if (!p.join(" ").toLowerCase().includes(k.toLowerCase())) throw new Hata(`${b.yer} sözlükçe kelimesi metinde yok: ${k}`);
    out.push(o);
  });
  if (!out.length) return out;
  const g = grupla(out, (x) => x.sinav.toLowerCase() + "-" + x.tur); for (const k of Object.keys(g)) yaz(`paket/${k}.json`, { t: g[k] });
  /* l: günlük oturum, set dosyasını indirmeden sıradaki yeni malzemeyi buradan seçer (n: metindeki kelime, b: soruların becerileri) */
  yaz("paket/dizin.json", { d: Object.entries(g).map(([k, l]) => ({ f: k, sinav: l[0].sinav, tur: l[0].tur, set: l.length, q: l.reduce((a, x) => a + x.s.length, 0), alan: l.reduce((o, x) => { const a = x.alan || "genel"; o[a] = (o[a] || 0) + x.s.length; return o; }, {}),
    l: l.map((x) => ({ id: x.id, lv: x.lv, q: x.s.length, ...(x.alan ? { alan: x.alan } : {}), ...(x.p ? { n: kelimeSay(x.p.join(" ")) } : {}), ...(x.s.some((s) => s.b) ? { b: x.s.map((s) => s.b || k) } : {}) })) })) });
  return out;
}

/* ---------- yazma: @@ id | grup | düzey | Type | Tür | en az kelime | dakika | aynı görev sayılan eski kimlik ---------- */
const sayilar = (t) => (t.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => +x.replace(",", "."));
const GORSEL = ["cizgi", "sutun", "tablo", "pasta", "surec", "harita"];
/* görselin verisi: G tür | başlık | birim | eksen (alt;üst;adım) ya da not, altında g satırları */
function gorsel(l) {
  const G = l.find((x) => x.i === "G"); if (!G) return null;
  const [tip, ad, birim, ek] = bol(G.v), r = alt(l, "g").map((x) => bol(x.v)), g = { tip, ad, birim }; if (!GORSEL.includes(tip) || !birim) throw new Hata(`${G.no} görsel satırı eksik`);
  if (tip === "surec") { g.a = r; if (ek === "dongu") g.dongu = 1; if (r.length < 5 || r.some((x) => x.length !== 3)) throw new Hata(`${G.no} süreçte en az beş aşama, her birinde simge | söz | not`); return g; }
  if (tip === "harita") { g.k = r.map(([ad2, s]) => [ad2, s.split(/\s*;\s*/).map((x) => { const m = /^(\S+) (\d+) (\d+) (\d+) (\d+) (.+)$/.exec(x); if (!m) throw new Hata(`${G.no} harita öğesi: ${x}`); return [m[1], +m[2], +m[3], +m[4], +m[5], m[6]]; })]); return g; }
  g.x = r[0][1].split(/\s*;\s*/); if (r[0][0] !== "x") throw new Hata(`${G.no} ilk g satırı x olmalı`);
  g.s = r.slice(1).map(([n, v]) => [n, v.split(/\s*;\s*/).map(Number)]); for (const [n, v] of g.s) if (v.length !== g.x.length || v.some(Number.isNaN)) throw new Hata(`${G.no} ${n}: değer sayısı x ile aynı olmalı`);
  if (ek === "toplam") g.toplam = 1; else if (ek) g.eksen = ek.split(";").map(Number);
  if (/^%/.test(birim)) for (const [n, v] of g.s) if (Math.abs(v.reduce((a, b) => a + b, 0) - 100) > 1e-9) throw new Hata(`${G.no} ${n}: yüzdelerin toplamı 100 değil`);
  return g;
}
/* "Belport@2010 / Ashford@2010 = 2" gibi hesapları veriden doğrular; geçen sayıları döndürür */
function hesap(g, v, no) {
  const deger = (a, b) => { let i = g.s.findIndex((s) => s[0] === a), j = g.x.indexOf(b); if (i < 0) { i = g.s.findIndex((s) => s[0] === b); j = g.x.indexOf(a); } if (i < 0 || j < 0) throw new Hata(`${no} veride yok: ${a}@${b}`); return g.s[i][1][j]; };
  const m = /^(.+?) (=|<|>) ([\d.]+)$/.exec(v); if (!m) throw new Hata(`${no} hesap satırı: ${v}`);
  const t = m[1].split(/ ([-+/*]) /).map((x, i) => (i % 2 ? x : x.includes("@") ? deger(...x.split("@")) : +x)); while (t.length > 1) { let i = t.findIndex((x) => x === "*" || x === "/"); if (i < 0) i = 1; const [a, o, b] = t.slice(i - 1, i + 2); t.splice(i - 1, 3, o === "*" ? a * b : o === "/" ? a / b : o === "+" ? a + b : a - b); }
  const s = t[0], h = +m[3]; if (!(m[2] === "=" ? Math.abs(s - h) < 1e-9 : m[2] === "<" ? s < h : s > h)) throw new Hata(`${no} hesap tutmuyor: ${v} (sonuç ${s})`); return h;
}
function yazma() {
  const G = {}, out = [], uyar = [];
  for (const d of dosyalar("yazma")) for (const b of dene(() => bloklar(d)) || []) dene(() => {
    if (b.tur === "@=") { const [k, sinav, en, tr] = b.ust; G[k] = { sinav, ad: [tr, en], ol: [] }; for (const x of b.l) { if (x.i === "##") { const [e, t] = bol(x.v); G[k].ol.push([t, e, []]); } else if (x.i === "z") G[k].ol.at(-1)[2].push(bol(x.v)); } return; }
    const [id, gr, lv, ad, tr, en, dk, eski] = b.ust, L = b.l, iki = (i) => alt(L, i).map((x) => { const v = bol(x.v); if (v.length !== 2) throw new Hata(`${x.no} iki dil bekleniyor`); return v; }); kimlik(id, b.yer);
    if (!G[gr] || !DUZEY.includes(lv) || !(+en > 0) || !(+dk > 0)) throw new Hata(`${b.yer} başlık hatalı`);
    const o = { id, gr, lv, ad, tr, en: +en, dk: +dk, q: alt(L, "q").map((x) => x.v), h: iki("h")[0], p: alt(L, "1").map((x) => bol(x.v)), S: alt(L, "S").map((x) => x.v), n: iki("N"), y: sozluk(alt(L, "y").map((x) => x.v).join(" ; ")), x: alt(L, "x").map((x) => { const [s, t, e] = bol(x.v), k = s.split(" => "); if (k.length !== 2 || !e) throw new Hata(`${x.no} "yanlış => doğru | neden | why" bekleniyor`); return [k[0], k[1], t, e]; }), z: iki("z") };
    if (eski) o.eski = eski; const R = alt(L, "R").map((x) => x.v); if (R.length) o.r = R;
    const D = alt(L, "D").map((x) => { const k = x.v.indexOf(": "); return [x.v.slice(0, k), x.v.slice(k + 2)]; }); if (D.length) o.d = D;
    const kay = kaynakSatir(L); if (kay.length) o.kaynak = kay;
    const eksik = [["görev", o.q.length], ["hedef", o.h], ["plan", o.p.length >= 3], ["not", o.n.length >= 2], ["kalıp", o.y.length >= 4], ["yanlış", o.x.length >= 2], ["denetim", o.z.length >= 2], ["tartışma", gr !== "td" || D.length === 3]].filter((x) => !x[1]).map((x) => x[0]); if (eksik.length) throw new Hata(`${b.yer} ${id}: eksik ${eksik.join(", ")}`);
    const kn = kelimeSay(o.S.join(" ")); if (kn < o.en) throw new Hata(`${b.yer} ${id}: örnek ${kn} kelime, en az ${o.en} olmalı`); o.kn = kn;
    if (gr === "i1") {
      const g = gorsel(L); if (!g) throw new Hata(`${b.yer} ${id}: görsel yok`); o.g = g; o.o = bol(tek(L, "o") || ""); o.c = iki("c"); if (o.o.length !== 2 || o.c.length < 2) throw new Hata(`${b.yer} ${id}: genel görünüm (o) ya da iki karşılaştırma (c) eksik`);
      if (g.s) { const izin = new Set([...g.x.flatMap(sayilar), ...g.s.flatMap((s) => [...s[1], ...sayilar(s[0])]), ...alt(L, "!").map((x) => hesap(g, x.v, x.no))]); for (const [ne, t] of [["örnek", o.S.join(" ")], ["genel görünüm", o.o.join(" ")], ...o.c.map((c) => ["karşılaştırma", c.join(" ")])]) for (const s of sayilar(t.replace(/yüzde (\d)/g, "$1"))) if (!izin.has(s)) throw new Hata(`${b.yer} ${id}: ${ne} içindeki ${s} veride yok`); }
    }
    /* kalıplar örnekte gerçekten geçmeli: kelimelerden birinin kökü aranır, kuşkulu olanlar uyarı olur */
    const T = o.S.join(" ").toLowerCase(); for (const [k] of o.y) { const u = k.toLowerCase().match(/[a-z']+/g), uz = Math.max(...u.map((w) => w.length)); if (!u.some((w) => (w.length >= 4 || w.length === uz) && T.includes({ overtake: "overtook", lead: "led" }[w] || w.slice(0, Math.max(3, w.length - 2))))) uyar.push(`${id}: "${k}" örnekte görünmüyor`); }
    /* desteye eklenince kalıbın yanında örnekten bir cümle dursun: köklerinin en çok geçtiği cümle */
    const cum = o.S.filter((x) => !x.startsWith("# ")).flatMap((x) => x.match(/(?:[^.!?]|\.(?=\d))+[.!?]*/g).map((c) => c.replace(/^- /, "").trim())).filter((c) => kelimeSay(c) > 3), kok = (w) => ({ overtake: "overtook", lead: "led" }[w] || w.slice(0, Math.max(3, w.length - 2)));
    o.y = o.y.map(([k, tr]) => { const u = k.toLowerCase().match(/[a-z']+/g), p = cum.map((c) => { const l = c.toLowerCase(); return (l.includes(k.toLowerCase()) ? 50 : 0) + u.reduce((a, w) => a + (l.includes(kok(w)) ? w.length : 0), 0); }); return [k, tr, cum[p.indexOf(Math.max(...p))]]; });
    out.push(o);
  });
  if (uyar.length) console.log("yazma uyarı:\n  " + uyar.join("\n  "));
  if (out.length) { yaz("yazma.json", { v: 1, g: G, t: out }); yaz("yazma/dizin.json", { d: out.map((x) => ({ id: x.id, gr: x.gr, lv: x.lv, ad: x.ad, tr: x.tr, dk: x.dk, ...(x.eski ? { eski: x.eski } : {}) })) }); }
  return out;
}

/* ---------- kelime dosyaları: @= konu | sıra | Title | Başlık | konu özeti | summary
   @@ konu-n | düzey (birlikte çalışılan üç kelime) ve altında ## kelime | düzey | tür | Türkçe karşılığı
   a anlam (TR | EN)   y ailesi: form (tür) = karşılık ; …   c kalıp TR | pattern EN | eşdizim = karşılık ; …
   w karıştırılan | fark | difference   !! yanlış => doğru | neden | why   s örnek cümle | çeviri   N romandaki anlamı | in novels
   Her kelimenin en az iki ayrı biçimde üç görevi olur; anahtar "kd:kume:sıra" olduğundan soru yalnız kümenin sonuna eklenir. ---------- */
const TURLER = ["n", "v", "adj", "adv", "prep", "phr"], kokte = (w0) => ((w) => w.replace(/(?:e|y|ate|ise|ze)$/, "").slice(0, Math.max(3, w.length - 3)))(w0.toLowerCase().split(" ")[0]);      // "account for" gibi çok kelimeli başlıkta ilk kelime çekimlenir
const esler = (v, yer) => v.split(" ; ").map((x) => { const k = x.indexOf(" = "); if (k < 1) throw new Hata(`${yer} "form = karşılık" bekleniyor: ${x}`); return [x.slice(0, k).trim(), x.slice(k + 3).trim()]; });      // karşılığın içinde noktalı virgül olabilir
function kelime() {
  const K = [], gorulen = new Set();
  for (const d of dosyalar("kelime")) { let konu = null; for (const b of dene(() => bloklar(d)) || []) dene(() => {
    if (b.tur === "@=") { const [id, no, en, tr, oz, ozEn] = b.ust; if (!ozEn) throw new Hata(`${b.yer} konu başlığı eksik`); konu = { f: id, no: +no, ad: [tr, en], oz: [oz, ozEn], t: [] }; K.push(konu); return; }
    const [id, lv] = b.ust; kimlik(id, b.yer); if (!konu || !id.startsWith(konu.f + "-") || !DUZEY.includes(lv)) throw new Hata(`${b.yer} küme başlığı hatalı: ${id}`);
    const W = [], s = []; let w = null;
    for (const x of b.l) { if (x.i === "##") { const [ad, l, tur, tr] = bol(x.v); if (!DUZEY.includes(l) || !tr) throw new Hata(`${x.no} kelime başlığı "kelime | düzey | tür | karşılık" olmalı`); w = { ad, lv: l, tur, tr, l: [], no: x.no }; W.push(w); } else if (!w) throw new Hata(`${x.no} kelimeden önce satır`); else w.l.push(x); }
    const cikti = W.map((x) => {
      const [bas, son] = soruBol(x.l), hata = (m) => { throw new Hata(`${x.no} ${x.ad}: ${m}`); }, iki = (i) => { const v = tek(bas, i); if (v === undefined) return undefined; const y = bol(v); if (y.length !== 2) hata(`${i} satırı iki alan olmalı`); return y; };
      if (gorulen.has(x.ad)) hata("iki kez yazılmış"); gorulen.add(x.ad);
      const y = esler(tek(bas, "y") || "", x.no).map(([k, tr]) => { const m = /^(.+?) \(([a-z, ]+)\)$/.exec(k); if (!m || m[2].split(", ").some((t) => !TURLER.includes(t))) hata("ailede tür eksik: " + k); return [m[1], m[2], tr]; });
      /* ekranda kelimenin kendisi ortada bir sütun olur: [sol, kelime, sağ, karşılığı] */
      const kokler = [x.ad.split(" ")[0], ...y.map((z) => z[0])].map((z) => z.toLowerCase().replace(/^self-/, "")).map((z) => z.slice(0, Math.max(3, z.length - (z.length > 5 ? 3 : z.length > 4 ? 2 : 1))));
      const ortala = ([en, tr]) => { const l = en.split(" "), i = l.findIndex((t) => kokler.some((k) => t.toLowerCase().startsWith(k))); if (i < 0) hata(`eşdizimde kelime yok: ${en}`); return [l.slice(0, i).join(" "), l[i], l.slice(i + 1).join(" "), tr]; };
      const c = alt(bas, "c").map((z) => { const [tr, en, l] = bol(z.v); if (!l) hata("eşdizim satırı üç alan olmalı"); return [[tr, en], esler(l, z.no).map(ortala)]; }), f = alt(bas, "w").map((z) => bol(z.v)), t = bas.find((z) => z.i === "!!");
      const o = { w: x.ad, lv: x.lv, t: x.tur, tr: x.tr, a: iki("a"), y, c, f, s: iki("s") }, N = iki("N"); if (N) o.n = N;
      if (t) { const [k, tr, en] = bol(t.v), q = k.split(" => "); if (q.length !== 2 || !en) hata("tuzak satırı"); o.x = [q[0], q[1], tr, en]; }
      const eksik = [["anlam", o.a], ["aile", y.length >= 2], ["eşdizim", c.length >= 2 && c.reduce((a, z) => a + z[1].length, 0) >= 5], ["karıştırılan", f.length && f.every((z) => z.length === 3)], ["tuzak", o.x], ["cümle", o.s && kelimeSay(o.s[0]) >= 9]].filter((z) => !z[1]).map((z) => z[0]); if (eksik.length) hata("eksik " + eksik.join(", "));
      if (!o.s[0].toLowerCase().includes(kokte(x.ad))) hata("örnek cümlede kelime yok");
      const q = sorular(son, { id: id + "." + x.ad, nerede: "dosya" }); if (q.length !== 3) hata("üç görev olmalı"); if (new Set(q.map((z) => z.tur + (z.tur === "mcq" ? z.b : ""))).size < 3 || new Set(q.map((z) => z.tur)).size < 2) hata("görevler birbirine benziyor");
      for (const z of q) { if (!BECERI[z.b]) hata("bilinmeyen beceri: " + z.b); if (z.tur === "mcq" && (z.o.length !== 4 || Object.values(z.x || {}).filter((n) => n.length === 2).length !== 3)) hata("dört şık ve her yanlış şıkka iki dilde gerekçe: " + z.q.slice(0, 40)); }
      s.push(...q); return o;
    });
    if (W.length !== 3) throw new Hata(`${b.yer} kümede üç kelime olmalı`);
    konu.t.push({ id, lv, w: cikti, s });
  }); }
  if (!K.length) return K;
  K.sort((a, b) => a.no - b.no);
  /* doğru şıkkın yeri konu içinde dengeli dağılsın: her dört soruda A, B, C, D birer kez, sırası karışık */
  for (const k of K) { let yer = [], n = 0; for (const u of k.t) for (const q of u.s) { if (q.tur !== "mcq") continue; if (!yer.length) yer = karistir([0, 1, 2, 3], k.f + n++); const a = q.a, b = yer.pop(); if (a === b) continue; [q.o[a], q.o[b]] = [q.o[b], q.o[a]]; const x = {}; for (const [h, y] of Object.entries(q.x)) x[+h === a ? b : +h === b ? a : h] = y; q.x = x; q.a = b; } }
  for (const k of K) yaz(`dosya/${k.f}.json`, { t: k.t });
  yaz("dosya/dizin.json", { d: K.map((k) => ({ f: k.f, ad: k.ad, oz: k.oz, set: k.t.length, kel: k.t.length * 3, q: k.t.reduce((a, x) => a + x.s.length, 0), l: k.t.map((x) => ({ id: x.id, lv: x.lv, w: x.w.map((w) => w.w), tr: x.w.map((w) => w.tr), q: x.s.length, b: x.s.map((s) => s.b) })) })) });
  return K;
}

const R = { okuma: okuma(), dinleme: dinleme(), ders: ders(), paket: paket(), yazma: yazma(), kelime: kelime() };
yaz("beceri.json", { b: BECERI, k: KONU });
const KP = kopru(R, yaz); hatalar.push(...KP.hatalar);
const KS = konusma({ yaz, dene, kimlik });
const say = { okuma: [R.okuma.length, R.okuma.reduce((a, x) => a + x.s.length, 0)], dinleme: [R.dinleme.length, R.dinleme.reduce((a, x) => a + x.s.length, 0)], ders: [R.ders.length, R.ders.reduce((a, x) => a + x.s1.length + x.s2.length + x.s3.length, 0)], paket: [R.paket.length, R.paket.reduce((a, x) => a + x.s.length, 0)], yazma: [R.yazma.length, 0], kelime: [R.kelime.reduce((a, k) => a + k.t.length * 3, 0), R.kelime.reduce((a, k) => a + k.t.reduce((b, x) => b + x.s.length, 0), 0)] };
for (const [k, [a, q]] of Object.entries(say)) console.log(`${k.padEnd(8)} ${String(a).padStart(4)} birim ${String(q).padStart(5)} soru`);
console.log(`konuşma  ${KS.ielts.length} IELTS + ${KS.mulakat.length} mülakat (${KS.soru} soru, hepsinin örnek cevabı var) + ${KS.tekrar.length} tekrar seti (${KS.cumle} cümle) + ${KS.karsilikli.length} sahne (${KS.soz} söz)`);
console.log(`köprü    ${String(KP.n).padStart(4)} kelime, ${KP.ayrim} elle yazılmış anlam ayrımı`);
if (hatalar.length) { console.error(`\n${hatalar.length} HATA\n` + hatalar.slice(0, 60).join("\n")); process.exitCode = 1; }
