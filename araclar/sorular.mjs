/* Depodaki bütün sorular tek biçimde. Denetim (denetim.mjs) ve anahtarsız çözüm (kor.mjs) buradan okur.
   Her soru: { id, kay, malz, sinav, alan, lv, tur, bec, metin: [paragraflar], ses: [[kim, söz]], q, pt, o: [şıklar], a, yanit, ek, tr, en, x, k, ders }
   a: şık sırası ya da "T" / "Y" gibi harf · yanit: yazılan cevabın kabul edilen biçimleri · x: şık → neden yanlış */
import fs from "node:fs";

export const KOK = new URL("../kaynak/", import.meta.url).pathname;
export const oku = (f) => JSON.parse(fs.readFileSync(KOK + f, "utf8"));
const DUZEYLER = ["a1", "a2", "b1", "b2", "c1", "c2"];
const liste = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);

/* derleyiciden çıkan soru (okuma, dinleme, ders, paket, dosya) */
const kur = (q, j, m) => ({
  ...m, id: `${m.on}:${m.malz}:${m.ek0 || ""}${j}`, no: j, tur: q.tur, bec: q.b || m.bec || null, q: q.q || "", pt: q.pt || null, soz: q.ses || null, o: q.o || null,
  a: typeof q.a === "number" || (typeof q.a === "string" && ["tfng", "ynng"].includes(q.tur)) ? q.a : null, yanit: Array.isArray(q.a) ? q.a : null, duzelt: q.d && q.tur === "hata" ? q.d : null,
  tr: q.e || null, en: q.n || null, x: q.x || {}, k: q.k || null, ders: q.ds || (q.tur !== "hata" ? q.d : null) || null, ipucu: q.i || null, par: !!q.par,
});

function birimler() {
  const M = [];
  for (const lv of DUZEYLER) for (const m of oku(`okuma/${lv}.json`).m) M.push({ on: "ok", kay: "okuma", malz: m.id, ad: m.ad, lv: m.lv, sinav: "", metin: m.p, s: m.s, kaynak: m.kaynak, kur: m.kur, h: m });
  for (const lv of DUZEYLER) for (const m of oku(`dinleme/${lv}.json`).m) M.push({ on: "dl", kay: "dinleme", malz: m.id, ad: m.ad, lv: m.lv, sinav: "", ses: m.ses, s: m.s, kaynak: m.kaynak, kur: m.kur, h: m });
  for (const lv of DUZEYLER) for (const m of oku(`ders/${lv}.json`).d) for (const b of ["s1", "s2", "s3"]) if (m[b]) M.push({ on: "ds", kay: "ders", malz: m.id, ek0: b[1] + ".", ad: m.ad, lv: m.lv, sinav: "", metin: b === "s3" ? m.m3 : null, s: m[b], kaynak: m.kaynak, kur: m.kur, h: m });
  for (const f of oku("paket/dizin.json").d.map((x) => x.f)) for (const m of oku(`paket/${f}.json`).t) M.push({ on: "pk", kay: "paket", malz: m.id, ad: m.ad || (m.y || [])[1] || m.id, lv: m.lv, sinav: m.sinav, alan: m.alan, altTur: m.tur, metin: m.p, s: m.s, kaynak: m.kaynak, kur: m.kur, h: m });
  for (const f of oku("dosya/dizin.json").d.map((x) => x.f)) for (const m of oku(`dosya/${f}.json`).t) M.push({ on: "ks", kay: "dosya", malz: m.id, ad: m.w.map((w) => w.w).join(", "), lv: m.lv, sinav: "", s: m.s, h: m });
  return M;
}

/* denemeler: yazılı ÖSYM kitapçıkları ({ b, m, s }) ve bölümlü denemeler ({ bolum }) */
function denemeler() {
  const out = [];
  for (const { id } of oku("deneme/dizin.json").d) {
    const e = oku(`deneme/${id}.json`), ust = { on: "dn", kay: "deneme", malz: id, sinav: e.sinav, lv: null };
    if (e.s) {
      e.s.forEach((q, j) => out.push({ ...ust, id: `dn:${id}:${j}`, no: j, bolum: e.b[q.b].ad, altTur: e.b[q.b].en, tur: "mcq", bec: q.t || null, metin: q.p ? e.m[q.p] : null, metinAd: q.p ? id + "/" + q.p : null, q: q.q, pt: null, soz: null, o: q.o, a: q.a, yanit: null, tr: q.e || null, en: q.n || null, x: q.x || {}, k: q.k || null, ders: q.d || null }));
      continue;
    }
    let j = 0;
    e.bolum.forEach((b, bi) => b.g.forEach((g) => g.s.forEach((q) => {
      out.push({ ...ust, id: `dn:${id}:${j}`, no: j, bolum: b.ad, baslik: b.baslik, altTur: g.tur, tur: g.tur === "match" ? "mcq" : g.tur, bec: q.t || null, yonerge: g.y, metin: g.m ? [g.m] : g.p || b.p ? (g.p || b.p).map((x) => (Array.isArray(x) ? (x[0] ? x[0] + "  " : "") + x[1] : x)) : null, metinAd: `${id}/${bi}${g.p ? "/" + (g.ad || g.p.length) : ""}`,
        ses: g.ses || b.ses || null, q: q.q || "", pt: null, soz: q.ses || null, on_: q.on || null, o: g.sec || q.o || null, sec: !!g.sec, a: typeof q.a === "number" || ["tfng", "ynng"].includes(g.tur) ? q.a : null, yanit: Array.isArray(q.a) ? q.a : g.tur === "harf" ? [q.a] : null, tr: q.e || null, en: q.n || null, x: q.x || {}, k: q.k || null, ders: q.d || null });
      j++;
    })));
  }
  return out;
}

export function hepsi() {
  const out = [];
  for (const m of birimler()) { const { s, h, ...ust } = m; s.forEach((q, j) => out.push(kur(q, j, ust))); }
  return [...out, ...denemeler()];
}
export const malzemeler = birimler;
export const duz = (s) => String(s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\*/g, "").replace(/\s+/g, " ").trim();
export const sozcukler = (s) => duz(s).match(/[a-zçğıöşü0-9']+/g) || [];
/* içeriğin parmak izi: soru, şık ya da anahtar değişirse eski denetim kaydı geçersiz sayılır */
export function iz(q) { let h = 2166136261; for (const c of JSON.stringify([q.metin, q.ses, q.q, q.pt, q.soz, q.o, q.a, q.yanit])) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export { liste };
