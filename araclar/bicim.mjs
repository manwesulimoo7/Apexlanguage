// Uygulamadaki kural tabanlı kök bulucunun bulamadığı çekimler (went -> go) özet sözlüğe eklenir; ardından sürüm yenilenir.
import fs from "fs";
const [, , uygulama, veri] = process.argv; const { lemmas } = await import(uygulama + "/src/speech.js");
const kok = new URL("../kaynak/", import.meta.url).pathname; const f = kok + "sozluk/ozet.tsv";
const satir = fs.readFileSync(f, "utf8").split("\n").filter((l) => !l.includes("\t>")); const var_ = new Set(satir.map((l) => l.split("\t")[0]));
const LEM = JSON.parse(fs.readFileSync(veri + "/langle-en-2026.1214.0/package/lemmas.json")); const FREQ = new Set(JSON.parse(fs.readFileSync(veri + "/langle-en-2026.1214.0/package/freq.json")));
const kitap = new Set(); for (const x of fs.readdirSync(kok + "kitap")) for (const b of JSON.parse(fs.readFileSync(kok + "kitap/" + x)).b) for (const p of b.p) for (const w of p.toLowerCase().match(/[a-z]+/g) || []) kitap.add(w);
const ek = [];
for (const [b, l] of Object.entries(LEM)) { const l0 = Array.isArray(l) ? l.find((x) => var_.has(x)) : l; if (!l0 || !var_.has(l0) || var_.has(b) || (!FREQ.has(b) && !kitap.has(b))) continue; if (lemmas(b).slice(1).find((x) => var_.has(x)) !== l0) ek.push(b + "\t>" + l0); }
fs.writeFileSync(f, [...satir, ...ek].join("\n"));
const bilinen = [...kitap].filter((w) => var_.has(w) || lemmas(w).some((x) => var_.has(x)) || ek.some((e) => e.startsWith(w + "\t"))).length;
console.log("düzensiz", ek.length, "kitaplardaki ayrı sözcük", kitap.size, "sözlükte", bilinen);
await import("./surum.mjs");
