/* KÖPRÜ — kitaplıkta işaretlenen kelimeden sınav düzeyinde bir cümleye.
   Edebî alıntı sınav metni sayılmaz: öğrencinin yakaladığı kelime için BİZİM yazdığımız metinlerden bir cümle bulunur.
   Kaynaklar sırasıyla: kelime dosyaları ve kopru/ayrim.txt (elle yazılmış, çevirili) → okuma parçaları → soru setlerinin metinleri →
   yazma örnekleri → ders örnekleri (çevirili). Sınav denemelerinden ve henüz çözülmemiş cümle sorularından cümle alınmaz: cevabı ele verirdi.
   Çıktı: kaynak/kopru/<ilk harf>.json = { kelime: { c: cümle, b: [baş, son], t: çeviri, k: [tür, kimlik, düzey, ad], r: [kitapta tr, en, makalede tr, en], n: [not tr, en], d: [dosya, küme] } } */
import fs from "node:fs";
import path from "node:path";
import { KAYNAK, BURASI, DUZEY, Hata, kelimeSay, bol } from "./ortak.mjs";

const HARF = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-z]+)*/g;
function sozlukOku() {
  const map = new Map(), bicim = new Map();
  for (const l of fs.readFileSync(path.join(KAYNAK, "sozluk/ozet.tsv"), "utf8").split("\n")) {
    const [w, tr, k] = l.split("\t"); if (!tr) continue; if (tr[0] === ">") { bicim.set(w, tr.slice(1)); continue; }
    const i = "123456".indexOf(k), e = { w, i: i >= 0 ? i : "abcdef".indexOf(k), sure: i >= 0 }, key = w.toLowerCase(); if (!map.has(key) || w === key) map.set(key, e);
  }
  return { map, bicim };
}
/* uygulamadaki findAll'un küçüğü: önce kendisi, sonra çekimli biçimin kökü */
function kokBul({ map, bicim }, ham) {
  const x = ham.toLowerCase().replace(/’/g, "'").replace(/'s$/, ""), s = [x, bicim.get(x)], ekle = (...c) => s.push(...c);
  if (/ies$|ied$/.test(x)) ekle(x.slice(0, -3) + "y"); if (/(s|x|z|ch|sh|o)es$/.test(x)) ekle(x.slice(0, -2)); if (/s$/.test(x) && !/ss$/.test(x)) ekle(x.slice(0, -1));
  if (/ed$/.test(x)) ekle(x.slice(0, -2), x.slice(0, -1), /(.)\1ed$/.test(x) ? x.slice(0, -3) : ""); if (/ing$/.test(x)) ekle(x.slice(0, -3), x.slice(0, -3) + "e", /(.)\1ing$/.test(x) ? x.slice(0, -4) : "");
  for (const y of s) { const e = y && map.get(y); if (e) return e; } return null;
}
const cumleler = (t) => (t.match(/(?:[^.!?]|[.!?](?=\S)|\b(?:Mr|Mrs|Ms|Dr|St|Prof|No|vs|a\.m|p\.m)\.(?=\s))+[.!?]+["”’]?/g) || []).map((x) => x.trim());
const BAGLI = /^(?:It|Its|This|These|They|Their|He|His|She|Her|That|Those|But|And|So|Yet|However|Such|Here|Then|Instead|Both|Neither|One|Another|Others|For example|In other words|As a result|Therefore|Thus|Even so|Still|Also|Similarly|In contrast)\b/;

export function kopru({ okuma, paket, yazma, ders, kelime }, yaz) {
  const D = sozlukOku(), O = new Map(), hatalar = [], DZ = { A1: 8, A2: 5, B1: 1, B2: 0, C1: 0, C2: 1.5 };
  const aday = (metin, k, ceza, tr) => {
    for (const c of tr ? [metin] : cumleler(metin)) {
      const n = kelimeSay(c); if (n < 7 || n > 30 || /____|\*\*/.test(c)) continue;
      const temel = ceza + DZ[k[2]] + Math.max(0, n - 20) * 0.6 + Math.max(0, 10 - n) * 0.8 + (BAGLI.test(c) ? 6 : 0) + (/[“”"]/.test(c) ? 4 : 0) + (/[()]/.test(c) ? 2 : 0) + (tr ? -2 : 0) + (/^[a-z]/.test(c) ? 20 : 0);
      const gec = new Map(); for (const m of c.matchAll(HARF)) { const w = m[0]; if (w.length < 3 || (/^[A-Z]/.test(w) && m.index)) continue; const e = kokBul(D, w); if (!e || e.w.includes(" ") || e.w.length < 3 || /^[A-Z]/.test(e.w) || e.i < (e.sure ? 1 : 2)) continue; gec.set(e.w, gec.has(e.w) ? null : [m.index, m.index + w.length]); }
      for (const [w, b] of gec) { if (!b) continue; const old = O.get(w); if (!old || temel < old.p) O.set(w, { p: temel, c, b, k, ...(tr ? { t: tr } : {}) }); }
    }
  };
  for (const m of okuma) for (const p of m.p) aday(p, ["okuma", m.id, m.lv, m.ad], 0);
  for (const s of paket) if (s.p) for (const p of s.p) aday(p.replace(/^\s+/, ""), ["paket", s.id, s.lv, ""], 1);
  for (const y of yazma) for (const p of y.S) if (!p.startsWith("# ")) aday(p.replace(/^- /, ""), ["yazma", y.id, y.lv, y.ad], 2);
  for (const d of ders) for (const b of d.bol) for (const [en, tr] of b.o) aday(en, ["ders", d.id, d.lv, d.ad], 3, tr);
  const yeri = (c, w0, no) => { const w = w0.split(" ")[0], l = [...c.matchAll(HARF)].filter((m) => { const e = kokBul(D, m[0]); return e && e.w.toLowerCase() === w; }), h = l.length ? l : [...c.matchAll(HARF)].filter((m) => m[0].toLowerCase().startsWith(w.slice(0, Math.max(3, w.length - 1)))); if (h.length !== 1) throw new Hata(`${no} "${w}" cümlede bir kez geçmeli: ${c}`); return [h[0].index, h[0].index + h[0][0].length]; };
  /* elle yazılmış ayrımlar */
  let ayrim = 0;
  fs.readFileSync(path.join(BURASI, "kopru/ayrim.txt"), "utf8").split("\n").forEach((s, j) => {
    if (!s.trim() || s.startsWith("//")) return; const no = `kopru/ayrim.txt:${j + 1}`, x = bol(s);
    try { if (x.length !== 7) throw new Hata(`${no} yedi alan olmalı`); const [w, kt, ke, at, ae, c, t] = x; O.set(w, { c, b: yeri(c, w, no), t, r: [kt, ke, at, ae] }); ayrim++; } catch (e) { if (!(e instanceof Hata)) throw e; hatalar.push(e.message); }
  });
  /* kelime dosyaları: cümlesi, çevirisi ve romandaki anlam notu dosyadan ("lead to" kitapta "lead" diye işaretlenir) */
  for (const k of kelime) for (const s of k.t) for (const w of s.w) { try { const ad = w.w.split(" ")[0], o = O.get(ad); if (o && o.r) { if (ad !== w.w) continue; throw new Hata(`kopru: "${w.w}" hem dosyada hem ayrim.txt'de`); } O.set(ad, { c: w.s[0], b: yeri(w.s[0], w.w, s.id), t: w.s[1], ...(w.n ? { n: w.n } : {}), d: [k.f, s.id] }); } catch (e) { if (!(e instanceof Hata)) throw e; hatalar.push(e.message); } }
  const g = {}; for (const [w, { p, ...o }] of [...O].sort((a, b) => (a[0] < b[0] ? -1 : 1))) (g[w[0]] = g[w[0]] || {})[w] = o;
  fs.mkdirSync(path.join(KAYNAK, "kopru"), { recursive: true }); for (const f of fs.readdirSync(path.join(KAYNAK, "kopru"))) if (/^[a-z]\.json$/.test(f) && !g[f[0]]) fs.rmSync(path.join(KAYNAK, "kopru", f));
  for (const h of Object.keys(g)) yaz(`kopru/${h}.json`, g[h]);
  yaz("kopru/dizin.json", { w: [...O.keys()].sort().join(" ") });
  return { n: O.size, ayrim, hatalar };
}
