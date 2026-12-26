/* Konuşma içeriği: Konuşma Sınavı setleri (her soruya örnek cevap) ve Karşılıklı Konuşma sahneleri.
   Yazım biçimi konusma/*.txt dosyalarının başında anlatılır. Çıktı: kaynak/konusma/{ielts,mulakat,tekrar,karsilikli}.json ve dizin.json */
import { dosyalar, bol, duz, kelimeSay, sozluk, DUZEY, Hata } from "./ortak.mjs";

const PARCA = "cnoaks", SESLER = ["f1", "f2", "m1", "m2"];
const SAYI = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|hundred|thousand)\b/i;   // tarayıcının tanıması sayıları rakamla yazar

function bloklar({ ad, metin }) {
  const out = []; let b = null;
  metin.split("\n").forEach((ham, j) => {
    const s = ham.trimEnd(), no = `${ad}:${j + 1}`; if (!s.trim() || s.startsWith("//")) return;
    const m = /^(@@|%[0-3]|\?\+|[?>\-&#=WABKsvi*])(?: (.*))?$/.exec(s); if (!m) throw new Hata(`${no} anlaşılmayan satır: ${s.slice(0, 70)}`);
    if (m[1] === "@@") { b = { ust: bol(m[2] || ""), l: [], yer: no }; out.push(b); return; }
    if (!b) throw new Hata(`${no} başlıktan önce satır var`); b.l.push({ i: m[1], v: (m[2] || "").trim(), no });
  });
  return out;
}
/* "{c} …  {n} …" → [["c", "…"], ["n", "…"]] */
function parcala(v, no, harf) {
  const p = v.split(/\{([a-z0-9])\} ?/); if (p[0].trim()) throw new Hata(`${no} cevap {c} gibi bir işaretle başlamalı`);
  const l = []; for (let k = 1; k < p.length; k += 2) { const t = p[k + 1].trim(); if (!harf.includes(p[k]) || !t) throw new Hata(`${no} bilinmeyen ya da boş parça: {${p[k]}}`); if (!/[.?!"]$/.test(t)) throw new Hata(`${no} parça cümle ortasında bitiyor: …${t.slice(-30)}`); l.push([p[k], t]); }
  return l;
}
const metni = (l) => l.map((x) => x[1]).join(" ");
function cevap(x, [az, cok], harf = PARCA) {
  if (!x || x.i !== ">") throw new Hata(`${x ? x.no : "?"} sorudan sonra örnek cevap bekleniyor`);
  const l = parcala(x.v, x.no, harf), n = kelimeSay(metni(l)); if (n < az || n > cok) throw new Hata(`${x.no} örnek cevap ${n} kelime; ${az}–${cok} olmalı`);
  if (harf === PARCA && (l[0][0] !== "c" || l.length < 2)) throw new Hata(`${x.no} cevap doğrudan karşılıkla ({c}) başlamalı, en az iki parça olmalı`); return l;
}
const ikili = (l, i, yer) => { const x = l.find((y) => y.i === i); if (!x) throw new Hata(`${yer} ${i} satırı yok`); const y = bol(x.v); if (y.length !== 2) throw new Hata(`${x.no} iki dilde olmalı`); return y; };
/* W ifadeleri cevaplarda harfi harfine geçmeli: ekranda altı çizilir */
function kaliplar(l, metin, yer) {
  const x = l.find((y) => y.i === "W"); if (!x) throw new Hata(`${yer} W satırı yok`); const w = sozluk(x.v), T = metin.toLowerCase();
  const yok = w.filter(([k]) => !T.includes(k.toLowerCase())); if (yok.length) throw new Hata(`${x.no} cevaplarda geçmeyen ifade: ${yok.map((y) => y[0]).join(", ")}`);
  if (w.length < 8) throw new Hata(`${x.no} en az sekiz ifade`); return w;
}

function ielts(b) {
  const [id, tr, en] = b.ust, o = { id, tr, en, p1: [], p2: null, p3: [], o1: [], o3: [] }, l = b.l; let yer = 0;
  for (let k = 0; k < l.length; k++) { const x = l[k], son = () => cevap(l[++k], yer === 3 ? [45, 115] : [18, 65]);
    if (x.i === "%1") { yer = 1; o.p1.push({ say: x.v, qs: [] }); o.o1.push([]); }
    else if (x.i === "%2") { yer = 2; o.p2 = { card: x.v, say: [], last: "", follow: "", kit: [] }; } else if (x.i === "%3") yer = 3;
    else if (x.i === "?" && yer === 1) { o.p1.at(-1).qs.push(x.v); o.o1.at(-1).push(son()); } else if (x.i === "?" && yer === 3) { o.p3.push(x.v); o.o3.push(son()); }
    else if (x.i === "-" && yer === 2) o.p2.say.push(x.v); else if (x.i === "&") o.p2.last = x.v; else if (x.i === "#") o.p2.kit = x.v.split(/\s*;\s*/);
    else if (x.i === ">" && yer === 2 && !o.o2) { o.o2 = cevap(x, [185, 300], "1234"); if (o.o2.map((y) => y[0]).join("") !== "1234") throw new Hata(`${x.no} kart cevabı {1}{2}{3}{4} sırasıyla dört bölüm olmalı`); }
    else if (x.i === "?+") { o.p2.follow = x.v; o.of = cevap(l[++k], [15, 45]); }
    else if (!"Wi".includes(x.i)) throw new Hata(`${x.no} beklenmeyen satır: ${x.i}`);
  }
  if (!en || o.p1.length !== 2 || o.p1.some((x) => x.qs.length !== 3) || !o.p2 || o.p2.say.length !== 3 || !o.p2.last || !o.p2.follow || o.p2.kit.length !== 4 || !o.o2 || o.p3.length !== 5) throw new Hata(`${b.yer} set eksik: 2×3 soru, üç maddeli kart, takip sorusu ve 5 tartışma sorusu olmalı`);
  o.w = kaliplar(l, [...o.o1.flat(), o.o2, o.of, ...o.o3].map(metni).join(" "), b.yer); o.i = ikili(l, "i", b.yer); return o;
}
function mulakat(b) {
  const [id, tr, en] = b.ust, giris = b.l.find((x) => x.i === "%0"), o = { id, tr, en, intro: giris && giris.v, qs: [], o: [] };
  b.l.forEach((x, k) => { if (x.i === "?") { o.qs.push(x.v); o.o.push(cevap(b.l[k + 1], [75, 125])); } });
  if (!en || !o.intro || o.qs.length !== 4) throw new Hata(`${b.yer} giriş ve dört soru olmalı`); o.w = kaliplar(b.l, o.o.map(metni).join(" "), b.yer); o.i = ikili(b.l, "i", b.yer); return o;
}
function tekrar(b) {
  const [id, tr, en] = b.ust, giris = b.l.find((x) => x.i === "%0"), o = { id, tr, en, intro: giris && giris.v, lines: [], b: [] };
  for (const x of b.l.filter((y) => y.i === "=")) { const p = x.v.split(" / "), c = p.join(" "); if (p.length < 2) throw new Hata(`${x.no} en az iki anlam öbeği`); if (/\d/.test(c) || SAYI.test(c)) throw new Hata(`${x.no} rakam ya da sayı adı var: ${c}`); if (/\s[A-Z](?!\b)/.test(c.slice(1))) throw new Hata(`${x.no} özel ad gibi duran kelime: ${c}`); o.lines.push(c); o.b.push(p); }
  const n = o.lines.map(kelimeSay); if (!en || !o.intro || n.length !== 7) throw new Hata(`${b.yer} giriş ve yedi cümle olmalı`); if (n.some((x, k) => k && x < n[k - 1])) throw new Hata(`${b.yer} cümleler kısadan uzuna gitmeli: ${n.join(", ")}`);
  o.i = ikili(b.l, "i", b.yer); return o;
}
/* "here's" içinde hem "here's" hem "here" aranabilsin (uygulamadaki eşleşme de böyle çalışır) */
const icinde = (metin, parca) => { const m = duz(metin), p = " " + duz(parca) + " "; return (" " + m + " ").includes(p) || (" " + m.replace(/'(?:s|re|ll|ve|d|m)\b/g, "") + " ").includes(p); };
function karsilikli(b) {
  const [id, lv, en, tr] = b.ust; if (!DUZEY.includes(lv) || !tr) throw new Hata(`${b.yer} başlık "kimlik | düzey | Title | Başlık" olmalı`);
  const [ki, v] = ikili(b.l, "v", b.yer), o = { id, lv, ad: [tr, en], s: ikili(b.l, "s", b.yer), ki, v, t: [], k: [], i: ikili(b.l, "i", b.yer) }; if (!SESLER.includes(v)) throw new Hata(`${b.yer} bilinmeyen ses: ${v}`);
  let y = null;
  for (const x of b.l) {
    if (x.i === "A") { y = ["a", x.v, ""]; o.t.push(y); } else if (x.i === "=") { if (!y || y[0] !== "a" || y[2]) throw new Hata(`${x.no} çeviri bir A satırının altında olmalı`); y[2] = x.v; }
    else if (x.i === "B") { const c = bol(x.v); if (c.length !== 2) throw new Hata(`${x.no} ipucu iki dilde olmalı`); y = ["b", c, [], []]; o.t.push(y); }
    else if (x.i === ">") y[2].push(x.v);
    else if (x.i === "*") { y[3] = x.v.split(" , ").map((z) => z.split("/").map((q) => q.trim())); for (const m of y[2]) { const eksik = y[3].filter((g) => !g.some((q) => icinde(m, q))); if (eksik.length) throw new Hata(`${x.no} örnek söyleyişte kilit parça yok: "${m}" ← ${eksik.map((g) => g.join("/")).join(", ")}`); } }
    else if (x.i === "K") o.k = sozluk(x.v);
  }
  const B = o.t.filter((x) => x[0] === "b");
  if (B.length < 5 || B.some((x) => x[2].length < 2 || !x[3].length) || o.t.some((x) => x[0] === "a" && !x[2]) || o.t.some((x, k) => k && x[0] === o.t[k - 1][0]) || o.t.at(-1)[0] !== "a") throw new Hata(`${b.yer} sahne eksik: sırayla konuşma, en az beş söz, her söze iki söyleyiş ve kilit parça, sonda karşıdakinin sözü`);
  if (o.k.length < 5) throw new Hata(`${b.yer} en az beş kalıp`); return o;
}

export function konusma({ yaz, dene, kimlik }) {
  const R = { ielts: [], mulakat: [], tekrar: [], karsilikli: [] }, kur = (ad) => (ad.includes("ielts") ? ["ielts", ielts] : ad.includes("mulakat") ? ["mulakat", mulakat] : ad.includes("tekrar") ? ["tekrar", tekrar] : ["karsilikli", karsilikli]);
  for (const d of dosyalar("konusma")) { const [tur, f] = kur(d.ad); for (const b of dene(() => bloklar(d)) || []) dene(() => { kimlik(b.ust[0], b.yer); R[tur].push(f(b)); }); }
  R.karsilikli.sort((a, b) => DUZEY.indexOf(a.lv) - DUZEY.indexOf(b.lv));
  for (const [k, l] of Object.entries(R)) if (l.length) yaz(`konusma/${k}.json`, { d: l });
  const ad = (x) => ({ id: x.id, tr: x.tr, en: x.en });
  yaz("konusma/dizin.json", { ielts: R.ielts.map((x) => ({ ...ad(x), k: x.p2.card })), mulakat: R.mulakat.map(ad), tekrar: R.tekrar.map(ad), d: R.karsilikli.map((x) => ({ id: x.id, lv: x.lv, ad: x.ad, s: x.s, n: x.t.filter((y) => y[0] === "b").length })) });
  R.soru = R.ielts.length * 13 + R.mulakat.length * 4; R.cumle = R.tekrar.length * 7; R.soz = R.karsilikli.reduce((a, x) => a + x.t.filter((y) => y[0] === "b").length, 0); return R;
}
