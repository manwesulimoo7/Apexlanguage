/* İçerik metinlerini uygulamanın okuduğu JSON dosyalarına çevirir.
   Çalıştır: node araclar/icerik/derle.mjs   (sonra node araclar/surum.mjs) */
import fs from "node:fs";
import path from "node:path";
import { KAYNAK, DUZEY, KONU, BECERI, bloklar, bol, dosyalar, sorular, sozluk, kelimeSay, Hata } from "./ortak.mjs";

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

/* ---------- dinleme: P yerine D (Konuşan: söz) ---------- */
function dinleme() {
  const out = [], eski = json("../content.json").listening;
  for (const d of dosyalar("dinleme")) for (const b of dene(() => bloklar(d)) || []) dene(() => {
    const [bas, son] = soruBol(b.l);
    if (b.tur === "@=") {
      const [id, konu, tr, sinav] = b.ust, e = eski.find((x) => x.id === id) || (cekirdekler || cekirdek("") || cekirdekler).dinleme.find((x) => x.id === id); if (!e) throw new Hata(`${b.yer} eski dinleme yok: ${id}`);
      kimlik(id, b.yer); const parca = e.script.split(" — "), p = parca.length >= 3 ? parca.map((x) => x.trim()) : [e.script], s = [], ek = []; let i = null;
      for (const x of b.l) { const m = /^\?(\d+)$/.exec(x.i); if (m) { i = { j: +m[1] - 1, l: [], b: x.v, no: x.no }; ek.push(i); } else if (x.i === "?") i = "yeni"; else if (i && i !== "yeni") i.l.push(x); }
      e.items.forEach((q, j) => { const z = ek.find((x) => x.j === j); if (!z) throw new Hata(`${b.yer} ${id} soru ${j + 1} zenginleştirilmemiş`); s.push(eskiSoru(q, z, p)); });
      out.push({ id, lv: e.lv, konu, aks: e.accent, ad: e.title, tr, sinav: sinav ? sinav.split(",") : [], ses: p.map((x, k) => [parca.length >= 3 ? "AB"[k % 2] : "A", x]), w: sozluk(tek(bas, "W") || ""), s: [...s, ...sorular(son, { id: id + ".y", ps: p })] }); return;
    }
    const [id, lv, konu, aks, ad, tr, sinav] = b.ust; kimlik(id, b.yer); if (!DUZEY.includes(lv) || !KONU[konu] || !["en-GB", "en-US"].includes(aks) || !tr) throw new Hata(`${b.yer} başlık hatalı`);
    const ses = alt(bas, "D").map((x) => { const k = x.v.indexOf(": "); if (k < 1) throw new Hata(`${x.no} "Konuşan: söz" bekleniyor`); return [x.v.slice(0, k), x.v.slice(k + 2)]; }), p = ses.map((x) => x[1]);
    const s = sorular(son, { id, ps: p }); if (!ses.length || s.length < 3) throw new Hata(`${b.yer} ${id}: ses metni ya da soru eksik`);
    out.push({ id, lv, konu, aks, ad, tr, sinav: sinav ? sinav.split(",") : [], ses, w: sozluk(tek(bas, "W") || ""), s });
  });
  if (!out.length) return out;
  const g = grupla(out, (x) => x.lv); for (const lv of DUZEY) if (g[lv]) yaz(`dinleme/${lv.toLowerCase()}.json`, { m: g[lv] });
  yaz("dinleme/dizin.json", { d: out.sort((a, b) => DUZEY.indexOf(a.lv) - DUZEY.indexOf(b.lv)).map((x) => ({ id: x.id, lv: x.lv, konu: x.konu, aks: x.aks, ad: x.ad, tr: x.tr, n: kelimeSay(x.ses.map((y) => y[1]).join(" ")), q: x.s.length, b: x.s.map((s) => s.b), kisi: new Set(x.ses.map((y) => y[0])).size, sinav: x.sinav })) });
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
  yaz("paket/dizin.json", { d: Object.entries(g).map(([k, l]) => ({ f: k, sinav: l[0].sinav, tur: l[0].tur, set: l.length, q: l.reduce((a, x) => a + x.s.length, 0), alan: l.reduce((o, x) => { const a = x.alan || "genel"; o[a] = (o[a] || 0) + x.s.length; return o; }, {}) })) });
  return out;
}

const R = { okuma: okuma(), dinleme: dinleme(), ders: ders(), paket: paket() };
yaz("beceri.json", { b: BECERI, k: KONU });
const say = { okuma: [R.okuma.length, R.okuma.reduce((a, x) => a + x.s.length, 0)], dinleme: [R.dinleme.length, R.dinleme.reduce((a, x) => a + x.s.length, 0)], ders: [R.ders.length, R.ders.reduce((a, x) => a + x.s1.length + x.s2.length + x.s3.length, 0)], paket: [R.paket.length, R.paket.reduce((a, x) => a + x.s.length, 0)] };
for (const [k, [a, q]] of Object.entries(say)) console.log(`${k.padEnd(8)} ${String(a).padStart(4)} birim ${String(q).padStart(5)} soru`);
if (hatalar.length) { console.error(`\n${hatalar.length} HATA\n` + hatalar.slice(0, 60).join("\n")); process.exitCode = 1; }
