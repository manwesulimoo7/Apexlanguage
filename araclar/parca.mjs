// Harf tamamlama (TOEFL "Complete the Words") için kitaplardan kendi başına okunan parçaları seçer:
// kaynak/parca/<düzey>-<n>.json (100'er kayıt: [kitap, bölüm, paragraf, metin]) + kaynak/parca/dizin.json
import fs from "fs";
const [, , uygulama] = process.argv; const K = await import(uygulama + "/src/kaynak.js"), S = await import(uygulama + "/src/soru.js");
const kok = new URL("../kaynak/", import.meta.url).pathname, d = K.parseDict(fs.readFileSync(kok + "sozluk/ozet.tsv", "utf8")), lib = JSON.parse(fs.readFileSync(kok + "kitaplik.json")).k;
const RED = /\b(kill|murder|corpse|blood|suicid|hang(ed)?|rape|naked|whip|slave|negro|savage|heathen|drunk|opium|cocaine|cannibal|torture|behead|devil|damn)/i, memo = new Map(), out = { B1: [], B2: [], C1: [] };
for (const b of lib) JSON.parse(fs.readFileSync(kok + `kitap/${b.id}.json`)).b.forEach((c, ci) => c.p.forEach((p, pi) => {
  if (!S.parcaUygun(p) || RED.test(p)) return; const g = S.harfKur(p, d); if (!g) return;
  const n = (p.match(K.WORD_RE) || []).length, zor = K.hardSpans(d, p, 2, memo).length / n, lv = zor < 0.05 ? "B1" : zor < 0.1 ? "B2" : "C1";   // B1 üstü kelimelerin payı
  out[lv].push([b.id, ci, pi, p]);
}));
let h = 7; const rnd = () => (h = (h * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
fs.rmSync(kok + "parca", { recursive: true, force: true }); fs.mkdirSync(kok + "parca"); const dizin = {};
for (const [lv, l] of Object.entries(out)) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } dizin[lv] = l.length; for (let i = 0; i < l.length; i += 100) fs.writeFileSync(kok + `parca/${lv}-${i / 100}.json`, JSON.stringify(l.slice(i, i + 100))); }
fs.writeFileSync(kok + "parca/dizin.json", JSON.stringify({ n: dizin })); console.log(dizin, Object.values(dizin).reduce((a, b) => a + b, 0));
for (const lv of Object.keys(out)) console.log(lv, out[lv][3][0], "→", out[lv][3][3].slice(0, 260));
