/* Anahtarsız çözüm: sorular cevap anahtarı ve açıklama olmadan yazdırılır, yeniden çözülür, sonra anahtarla karşılaştırılır.
     node araclar/kor.mjs durum                       hangi kümede kaç soru çözülmedi
     node araclar/kor.mjs yaz <küme> <klasör> [KB]    çözülmemiş soruları parça parça yazar (varsayılan 24 KB)
     node araclar/kor.mjs bak <klasör>/<parça>.txt <cevaplar.txt>   karşılaştırır; tutanları kor/kayit.json'a işler
   Cevap satırı: "12 B" · "13 NG" · "14 collapsed" · "15 C ? ikinci cevap da olabilir: D" (soru işareti: tutsa da kaydedilmez, elle bakılır)
   Kayıt, sorunun parmak izini tutar: soru, şık ya da anahtar değişirse o soru yeniden çözülür. */
import fs from "node:fs";
import path from "node:path";
import { hepsi, iz, duz } from "./sorular.mjs";

const H = hepsi(), YOL = new URL("./kor/kayit.json", import.meta.url).pathname;
const KAYIT = fs.existsSync(YOL) ? JSON.parse(fs.readFileSync(YOL, "utf8")) : {};
const HARF = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", kume = (q) => (q.kay === "deneme" ? q.malz : q.kay === "paket" ? `${q.sinav}-${q.altTur}${q.alan ? "_" + q.alan : ""}`.toLowerCase() : `${q.kay}-${q.lv}`.toLowerCase());
const acik = (q) => !(KAYIT[q.id] && KAYIT[q.id][0] === iz(q));
const [, , is, A, B, C] = process.argv;

function yazdir(q, no, son) {
  const s = [], bas = q.metinAd || q.malz + (q.kay === "ders" ? (q.metin ? "/3" : "") : "");
  const govde = JSON.stringify([q.metin, q.ses]); // aynı bölümde birkaç konuşma ya da paragraf olabilir: her biri kendi sorusundan önce yazılır
  if (bas !== son.bas || govde !== son.govde) {
    son.bas = bas; son.govde = govde; s.push(`\n===== ${bas}${q.sinav ? " · " + q.sinav : ""}${q.altTur ? " · " + q.altTur : ""}${q.lv ? " · " + q.lv : ""}`);
    if (q.metin) q.metin.forEach((p, i) => s.push(`[${HARF[i]}] ${p}`));
    if (q.ses) q.ses.forEach(([k, m]) => s.push(`${k}: ${m}`));
  }
  if (q.yonerge && q.yonerge !== son.y) { son.y = q.yonerge; s.push(`(yönerge) ${q.yonerge}`); }
  if (q.sec) { const l = q.o.map((x, i) => `${HARF[i]}) ${x}`).join(" | "); if (l !== son.sec) { son.sec = l; s.push(`(seçenekler) ${l}`); } }
  const tur = { tfng: " [T/F/NG]", ynng: " [Y/N/NG]", fill: " [yaz]", dizi: " [sırala]", hata: " [yanlış parça + düzeltme]", harf: " [tamamla]" }[q.tur] || (q.par ? " [paragraf]" : "");
  if (q.on_) s.push(`   ${Array.isArray(q.on_) ? q.on_.join(" ") : q.on_}`);
  if (q.pt) s.push(`   «${q.pt}»`);
  if (q.soz) q.soz.forEach((x) => s.push(`   ${Array.isArray(x) ? x.join(": ") : x}`));
  s.push(`${no}.${tur} ${q.q}`);
  if (q.tur === "hata") s.push("   " + q.o.map((x, i) => `(${HARF[i]}) ${x}`).join(" "));
  else if (q.o && !q.sec) s.push("   " + q.o.map((x, i) => `${HARF[i]}) ${x}`).join("  "));
  return s.join("\n");
}

if (is === "durum") {
  const m = new Map(); for (const q of H) { const k = kume(q), o = m.get(k) || [0, 0]; o[0]++; if (acik(q)) o[1]++; m.set(k, o); }
  for (const [k, [n, a]] of m) console.log(`${k.padEnd(28)} ${String(n).padStart(4)} soru, ${a} çözülmedi`);
  console.log(`toplam ${H.length}, çözülmemiş ${H.filter(acik).length}`);
} else if (is === "yaz") {
  const sinir = (Number(C) || 24) * 1024, l = H.filter((q) => (kume(q) === A || kume(q).startsWith(A + "-") || A === "hepsi" || q.kay === A) && acik(q));
  fs.mkdirSync(B, { recursive: true }); let parca = 0, govde = [], ids = [], boy = 0, son = {}, no = 0;
  const kapat = () => { if (!ids.length) return; parca++; const ad = `${A}-${String(parca).padStart(2, "0")}`; fs.writeFileSync(path.join(B, ad + ".txt"), govde.join("\n") + "\n"); fs.writeFileSync(path.join(B, ad + ".json"), JSON.stringify(ids)); console.log(ad, ids.length, "soru", Math.round(boy / 1024) + " KB"); govde = []; ids = []; boy = 0; son = {}; no = 0; };
  for (let i = 0; i < l.length; i++) {
    const q = l[i], yeniMetin = i === 0 || (q.metinAd || q.malz) !== (l[i - 1].metinAd || l[i - 1].malz);
    if (yeniMetin && boy > sinir * 0.82) kapat();
    no++; const s = yazdir(q, no, son); govde.push(s); ids.push(q.id); boy += Buffer.byteLength(s);
  }
  kapat();
} else if (is === "bak") {
  const ids = JSON.parse(fs.readFileSync(A.replace(/\.txt$/, ".json"), "utf8")), M = new Map(H.map((q) => [q.id, q])), gun = new Date().toISOString().slice(0, 10), verilen = new Map();
  for (const satir of fs.readFileSync(B, "utf8").split("\n")) { const m = satir.match(/^\s*(\d+)[.):]?\s+(.+?)\s*$/); if (m) verilen.set(Number(m[1]), m[2]); }
  let tuttu = 0; const fark = [], soru = [];
  const sade = (s) => duz(s).replace(/\bcan't\b/g, "cannot").replace(/\bwon't\b/g, "will not").replace(/n't\b/g, " not").replace(/'m\b/g, " am").replace(/'re\b/g, " are").replace(/'ll\b/g, " will").replace(/\b(he|she|it|that|there|here|what|who|where)'s\b/g, "$1 is").replace(/[.,!?;:"()\-–—]/g, " ").replace(/\s+/g, " ").trim();
  ids.forEach((id, i) => {
    const q = M.get(id), c = verilen.get(i + 1); if (!q) return fark.push(`${i + 1} ${id}: soru artık yok`); if (!c) return fark.push(`${i + 1} ${id}: cevap verilmedi`);
    const [cevap, ...not] = c.split(/\s+\?\s*/), kusku = /\s\?/.test(c);
    let dogru, anahtar;
    if (q.tur === "hata") { anahtar = `${HARF[q.a]} → ${q.duzelt}`; const [h, ...d] = cevap.split(/\s*→\s*|\s+->\s+/); dogru = h.trim() === HARF[q.a] && (!d.length || liste(q.duzelt).some((x) => sade(x) === sade(d.join(" ")))); }
    else if (q.yanit) { anahtar = q.yanit.join(" / "); dogru = q.yanit.some((x) => sade(x) === sade(cevap) || (q.tur === "harf" && sade((q.on_ || "") + x) === sade(cevap))); }
    else if (typeof q.a === "string") { anahtar = q.a; dogru = cevap.trim() === q.a; }
    else { anahtar = HARF[q.a]; dogru = cevap.trim() === anahtar; }
    if (dogru && !kusku) { tuttu++; KAYIT[id] = [iz(q), gun]; return; }
    (dogru ? soru : fark).push(`${i + 1} ${id}\n   soru: ${q.pt ? "«" + q.pt + "» " : ""}${q.q}\n   ${q.o ? q.o.map((x, k) => HARF[k] + ") " + x).join(" · ") : ""}\n   verilen: ${c} · anahtar: ${anahtar}\n   açıklama: ${q.en || q.tr}`);
  });
  function liste(x) { return Array.isArray(x) ? x : String(x).split(" / "); }
  fs.mkdirSync(path.dirname(YOL), { recursive: true }); fs.writeFileSync(YOL, "{\n" + Object.keys(KAYIT).filter((k) => M.has(k)).sort().map((k) => `${JSON.stringify(k)}: ${JSON.stringify(KAYIT[k])}`).join(",\n") + "\n}\n");
  console.log(`${ids.length} soru: ${tuttu} tuttu, ${fark.length} tutmadı, ${soru.length} kuşkulu`); if (fark.length) console.log("\nTUTMAYANLAR\n" + fark.join("\n")); if (soru.length) console.log("\nKUŞKULU (cevap aynı)\n" + soru.join("\n"));
} else console.log("kullanım: durum | yaz <küme> <klasör> [KB] | bak <parça.txt> <cevaplar.txt>");
