// Uygulamadaki kural tabanlı kök bulucunun bulamadığı çekimler (went -> go) özet sözlüğe eklenir; sayım dosyası yazılır.
import fs from "fs";
const [, , uygulama, veri] = process.argv; const { lemmas } = await import(uygulama + "/src/speech.js");
const kok = new URL("../kaynak/", import.meta.url).pathname; const f = kok + "sozluk/ozet.tsv";
const satir = fs.readFileSync(f, "utf8").split("\n").filter((l) => !l.includes("\t>")); const var_ = new Set(satir.map((l) => l.split("\t")[0]));
const LEM = JSON.parse(fs.readFileSync(veri + "/langle-en-2026.1214.0/package/lemmas.json")); const FREQ = new Set(JSON.parse(fs.readFileSync(veri + "/langle-en-2026.1214.0/package/freq.json")));
const kitap = new Set(); for (const x of fs.readdirSync(kok + "kitap")) for (const b of JSON.parse(fs.readFileSync(kok + "kitap/" + x)).b) for (const p of b.p) for (const w of p.toLowerCase().match(/[a-z]+/g) || []) kitap.add(w);
const ek = [];
for (const [b, l] of Object.entries(LEM)) { const l0 = Array.isArray(l) ? l.find((x) => var_.has(x)) : l; if (!l0 || !var_.has(l0) || var_.has(b) || (!FREQ.has(b) && !kitap.has(b))) continue; if (lemmas(b).slice(1).find((x) => var_.has(x)) !== l0) ek.push(b + "\t>" + l0); }
fs.writeFileSync(f, [...satir, ...ek].join("\n"));
let anlam = 0; const bilinen = [...kitap].filter((w) => var_.has(w) || lemmas(w).some((x) => var_.has(x)) || ek.some((e) => e.startsWith(w + "\t"))).length;
const K = JSON.parse(fs.readFileSync(kok + "kitaplik.json")).k, C = JSON.parse(fs.readFileSync(kok + "cumle/dizin.json"));
const bilgi = { v: +new Date().toISOString().slice(0, 10).replaceAll("-", ""), kitap: K.length, bolum: K.reduce((a, x) => a + x.b.length, 0), kelime: K.reduce((a, x) => a + x.n, 0), ses: Math.round(K.reduce((a, x) => a + (x.sn || 0), 0) / 3600), madde: satir.length, cumle: Object.values(C.n).reduce((a, b) => a + b, 0) };
fs.writeFileSync(kok + "bilgi.json", JSON.stringify(bilgi)); console.log("düzensiz", ek.length, ek.slice(0, 12), "kitaplardaki ayrı sözcük", kitap.size, "sözlükte", bilinen, bilgi);
