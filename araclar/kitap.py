"""Kitapları bölümlere ayırır, düzeyini ölçer, kaynak/kitap/<kimlik>.json ve kaynak/kitaplik.json yazar.
Kullanım: python3 -I ... yerine: METIN=<gutenberg metinlerinin klasörü> VERI=<sözlük verisi klasörü> python3 kitap.py"""
import json, os, re, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitaplar import K, R, SES, A
METIN = os.environ["METIN"]; CIKTI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kaynak")
def ham(n):
    b = open(f"{METIN}/{n}.txt", "rb").read()
    for enc in ("utf-8", "cp1252"):
        try: t = b.decode(enc); break
        except UnicodeDecodeError: pass
    t = t.replace("\r\n", "\n").replace("\r", "\n").lstrip("\ufeff")
    m = re.search(r"\*\*\* ?START OF (THIS|THE) PROJECT GUTENBERG.*?\*\*\*", t, re.S) or re.search(r"\*END[* ]*THE SMALL PRINT.*?\n", t); s = m.end() if m else 0
    m = re.search(r"\*\*\* ?END OF (THIS|THE) PROJECT GUTENBERG|End of (the |this )?Project Gutenberg", t[s:]); e = s + m.start() if m else len(t)
    return t[s:e]
KUCUK = set("a an the and or but nor of in on at to by for from with into onto as is its it's than that this".split())
def baslik(s):
    s = re.sub(r"\s+", " ", s.replace("_", "")).strip(" .:—-|"); s = re.sub(r"\s*\[.*?\]\s*$", "", s)
    if len(s) < 2: return s
    s = re.sub(r"\s*--?\s*[Cc]ontinued$", " (continued)", s); s = re.sub(r"\s*--+\s*", ": ", s)
    harf = [c for c in s if c.isalpha()]
    if harf and sum(c.isupper() for c in harf) / len(harf) > .7:
        w = s.lower().split(" "); o = []
        for i, x in enumerate(w):
            if i and x in KUCUK: o.append(x); continue
            j = next((k for k, c in enumerate(x) if c.isalpha()), None); o.append(x if j is None else x[:j] + x[j].upper() + x[j+1:])
        s = " ".join(o); s = re.sub(r"\b(Mr|Dr|Mrs|St)\b(?!\.)", r"\1.", s) if re.search(r"\b(MR|DR|MRS)\.", " ".join(w).upper()) else s
        s = re.sub(r"\b([IVXL]+)\b", lambda m: m.group(1).upper(), s); s = re.sub(r"\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix)\b", lambda m: m.group(1).upper(), s)
    return s
def paragraflar(L, o={}):
    t = "\n".join(L); t = re.sub(r"\[(?:Illustration|Picture|Transcriber|Footnote|Note)[^\[\]]*(?:\[[^\]]*\][^\[\]]*)*\]", "\n\n", t, flags=re.S); t = re.sub(r"\[\d+\]|\{\d+\}", "", t)
    out = []
    for p in re.split(r"\n\s*\n", t):
        l = [x.rstrip() for x in p.split("\n") if x.strip()]
        if not l: continue
        if re.fullmatch(r"[\s*\-—_.=]+", " ".join(l)): continue
        siir = len(l) > 1 and all(len(x.strip()) < 58 for x in l) and sum(x.startswith("  ") for x in l) >= len(l) * .8
        s = ("\n" if siir else " ").join(x.strip() for x in l)
        s = re.sub(r"_([^_]*)_", r"\1", s, flags=re.S).replace("_", ""); s = re.sub(r"(?<=\w)--(?=\w)|\s*--+\s*", "—", s); s = re.sub(r"[ \t]+", " ", s).lstrip("|").strip()
        s = re.sub(r"—(?=[\"”’'])", "—", s)
        if not s or re.fullmatch(r"(THE END\.?|FINIS\.?|The End\.?|END OF .*|\d+)", s): continue
        out.append(s)
    # sayfa sonunda bölünmüş paragrafları birleştir
    r = []
    for s in out:
        if r and re.match(r"[a-z]", s) and not re.search(r"[.!?:;”\"’')\n]$", r[-1]) and "\n" not in r[-1]: r[-1] += " " + s
        else: r.append(s)
    return r
def say(ps): return sum(len(p.split()) for p in ps)
def kes(L, bas, minw=120, o={}):
    """bas: [(satır, başlık, gövdenin başladığı satır)] -> bölümler; içindekiler listesi kısa kaldığı için elenir"""
    out = []
    for k, (i, t, g) in enumerate(bas):
        ps = paragraflar(L[g:bas[k+1][0] if k + 1 < len(bas) else len(L)], o)
        if say(ps) >= minw: out.append([baslik(t), ps])
    return out
def altbaslik(L, i, azami=110):
    """bölüm numarasının altındaki kısa satır(lar) başlıktır"""
    j = i + 1
    while j < len(L) and not L[j].strip(): j += 1
    k = j
    while k < len(L) and L[k].strip(): k += 1
    s = " ".join(x.strip() for x in L[j:k])
    if 0 < len(s) <= azami and (not re.search(r"[a-z][.!?]$", s) or s.isupper()) : return s, k
    return "", i + 1
def bol(n, kural, o):
    t = ham(n)
    for a, b in o.get("degis", []): assert a in re.sub(r"\s+", " ", t), a; t = re.sub(r"\s+".join(map(re.escape, a.split())), b, t)
    for a, b in zip(o.get("kes", []), o.get("kesyeni", [])):
        rx = r"\s+".join(map(re.escape, a.split())); assert re.search(rx, t), a; t = re.sub(rx, lambda m: " " + b.strip() if a.startswith(" ") else b, t)
    if o.get("son"): t = t[:t.rindex(o["son"])]
    L = t.split("\n"); bos = lambda i: i < 0 or i >= len(L) or not L[i].strip()
    if kural in ("bolum", "stave"):
        rx = re.compile(R["bolum"] if kural == "bolum" else r"^STAVE [IVX]+:\s+(?P<t>.*)$"); bas = []
        for i, l in enumerate(L):
            m = rx.match(l.strip())
            if m and (bos(i-1) or bos(i+1)):
                b = m.group("t").strip(); g = i + 1
                if b:
                    if not bos(i+1) and len(b) > 8 and len(L[i+1].strip()) < 60 and bos(i+2): b += " " + L[i+1].strip(); g = i + 2
                else: b, g = altbaslik(L, i)
                bas.append((i, b, g))
            elif o.get("epilog") and re.match(r"^(THE )?EPILOGUE\.?$", l.strip()): bas.append((i, "Epilogue", i + 1))
        return kes(L, bas, o.get("min", 200), o)
    if kural in ("roma", "carmilla", "roma2"):
        rx = re.compile(R["roma"]); bas = []
        if o.get("ilk"):  # ilk bölüm numarasız başlıyor olabilir
            i0 = next(i for i, l in enumerate(L) if re.search(r"[a-z]{3,}.*[a-z]{3,}.*[a-z]{3,}.*[a-z]{3,}.*[a-z]{3,}", l) and len(l) > 55); bas.append((i0 - 1, "", i0))
        for i, l in enumerate(L):
            s = l.strip()
            if rx.match(s) and bos(i-1): b, g = altbaslik(L, i, 70); bas.append((i, b if b != "I" else "", g))
            elif re.match(r"^(THE )?(PROLOGUE|EPILOGUE|Prologue|Epilogue)\.?$", s) and bos(i-1) and (o.get("epilog") or kural == "carmilla"): bas.append((i, s, i + 1))
        r = kes(L, bas, 120, o)
        if o.get("giris"):
            ilk = next(i for i, l in enumerate(L) if rx.match(l.strip()) and bos(i-1)); i0 = next(i for i, l in enumerate(L) if len(l) > 60); r.insert(0, [o["giris"], paragraflar(L[i0:ilk])])
        return r
    if kural in ("romab", "sayi", "sherlock"):
        rx = re.compile(R["romab"] if kural == "romab" else R["sayi"] if kural == "sayi" else r"^(?:ADVENTURE |Adventure )?[IVX]+\. (?P<t>\S.*)$")
        return kes(L, [(i, m.group("t"), i + 1) for i, l in enumerate(L) for m in [rx.match(l.strip())] if m and bos(i+1) and bos(i-1)], o.get("min", 300), o)
    if kural in ("buyuk", "liste"):
        bas = []; ist = {re.sub(r"\W", "", x).lower(): x for x in o.get("b", [])}
        for i, l in enumerate(L):
            s = l.strip()
            if not s or not bos(i-1) or not bos(i+1): continue
            if kural == "liste":
                if re.sub(r"\W", "", s).lower() in ist: bas.append((i, s, i + 1))
            elif s.isupper() and 5 <= len(s) <= 60 and s not in o.get("atla", []) and not re.match(r"^(BY (?!COURIER)|[IVXLC]+\.? |\d+\. |PART |[“\"*])", s): bas.append((i, s, i + 1))
        r = kes(L, bas, o.get("min", 300), o); dis = {baslik(x) for x in o.get("at", []) + o.get("cikar", [])}
        if o.get("al"): al = {baslik(x) for x in o["al"]}; return [x if x[0] in al else [x[0], None] for x in r]
        cik = {baslik(x) for x in o.get("cikar", [])}
        return [[x[0], None] if x[0] in cik else x for x in r if x[0] not in dis or x[0] in cik]
    if kural == "tek":
        ps = paragraflar(L); i = next(k for k, p in enumerate(ps) if len(p.split()) > 12 and not re.search(r"Produced by|Proofread|pgdp|First published|HTML version|Copyright|Frederick Warne|Printed", p)); return [["", ps[i:]]]
    if kural == "ezop":
        ic = t.index("Aesop's Fables\n\n\n"); L = t[ic + 14:].split("\n"); b = [i for i, l in enumerate(L) if re.match(r"^  [A-Z]\S", l) and not re.search(r"[.!?,;]$", l.strip()) and bos(i-1) and bos(i+1)]
        return kes(L, [(i, L[i].strip(), i + 1) for i in b], 25)
    if kural == "gece":
        bas = []
        for i, l in enumerate(L):
            s = l.strip()
            if not s or not bos(i-1): continue
            if re.match(r"^The Story of the Three Calenders, Sons of Kings,$", s): bas.append((i, "The Story of the Three Calenders", i + 2)); continue
            if bos(i+1) and not s.endswith((".", ",")) and len(s) < 80 and (s == "The Arabian Nights" or re.match(r"^((First|Second|Third|Fourth|Fifth|Sixth|Seventh and Last) Voyage|(The (Story|Adventures?|Little|Enchanted|Seven)|Noureddin|Aladdin) .{3,70})$", s)): bas.append((i, s, i + 1))
        return kes(L, bas, 250)
    if kural == "rip":
        i = next(k for k, l in enumerate(L) if l.startswith("Whoever has made a voyage")); j = next(k for k, l in enumerate(L) if k > i and l.strip() in ("NOTE", "POSTSCRIPT")); return [["", paragraflar(L[i:j])]]
    if kural == "frank":
        return kes(L, [(i, l.strip(), i + 1) for i, l in enumerate(L) if re.match(r"^(Letter|Chapter) \d+$", l.strip())], 200)
    if kural == "opera":
        bas = []
        for i, l in enumerate(L):
            s = l.strip(); m = re.match(r"^Chapter\s+[IVXLC]+\s+(.*)$", s)
            if m: bas.append((i, m.group(1), i + 1))
            elif re.match(r"^(Prologue|PROLOGUE|Epilogue|EPILOGUE)\.?$", s): bas.append((i, s, i + 1))
        return kes(L, bas, 400)
    if kural == "hazine":
        bas = []
        for i, l in enumerate(L):
            if re.match(r"^\s*\d{1,2}\s*$", l) and bos(i-1): b, g = altbaslik(L, i); bas.append((i, b, g))
        return kes(L, bas, 500)
    if kural == "siyah":
        return kes(L, [(i, re.sub(r"^\d\d\s+", "", l.strip()), i + 1) for i, l in enumerate(L) if re.match(r"^\s*\d\d\s+[A-Z]", l) and bos(i+1)] , 200)
    if kural == "prenses":
        bas = []
        for i, l in enumerate(L):
            if re.match(r"^\s*\d{1,2}\s*$", l) and bos(i-1): b, g = altbaslik(L, i); bas.append((i, b, g))
        return kes(L, bas, 500)
    if kural == "tarih":
        bas = []
        for i, l in enumerate(L):
            if re.match(r"^\s*[IVXL]+\s*$", l) and bos(i-1): b, g = altbaslik(L, i); bas.append((i, b, g))
            elif l.strip() == "CHRONOLOGICAL TABLE": bas.append((i, "CHRONOLOGICAL TABLE", i + 1))
        r = [x for x in kes(L, bas, 350) if x[0]]; kotu = re.compile(r"\b(nordic|negroid|mongoloid)\b", re.I); d = []
        for b, ps in r:
            if b == "Chronological Table": continue
            d.append([b, None if sum(len(kotu.findall(p)) for p in ps) >= 2 else ps])
        return d
    if kural == "ermis":
        ad = "Coming of the Ship,Love,Marriage,Children,Giving,Eating and Drinking,Work,Joy and Sorrow,Houses,Clothes,Buying and Selling,Crime and Punishment,Laws,Freedom,Reason and Passion,Pain,Self-Knowledge,Teaching,Friendship,Talking,Time,Good and Evil,Prayer,Pleasure,Beauty,Religion,Death,Farewell".split(",")
        i = next(k for k, l in enumerate(L) if "Almustafa, the" in l); ps = [p.lstrip("|") for p in paragraflar(L[i:])]; r = [["The Coming of the Ship", []]]; k = 1
        for p in ps:
            if k < 28 and ((ad[k] == "Farewell" and p.startswith("And now it was evening")) or (ad[k] != "Farewell" and len(p) < 260 and re.search(r"(speak|tell us|what|came forth|asked?)", p, re.I) and re.search(r"\b(of|our|now of) " + ad[k], p, re.I))): r.append([("On " if ad[k] != "Farewell" else "The ") + ad[k], []]); k += 1
            r[-1][1].append(re.sub(r"\{\d+\}", "", p))
        return r
    if kural == "bilim": return bilim(t)
    raise ValueError(kural)
def bilim(t):
    L = t.split("\n"); bas = []
    for i, l in enumerate(L):
        if re.match(r"^[IVX]+$", l.strip()) and not L[i-1].strip():
            j = i + 1
            while not L[j].strip(): j += 1
            if L[j].strip().isupper(): bas.append((i, L[j].strip(), j + 1))
    out = []
    for ad, ps in kes(L, bas, 1500):
        if ad == "The Ascent of Man": continue  # 1922'nin insan ırkları görüşü; alınmadı
        cur = [ad, []]; kendi = []
        for p in ps:
            if re.fullmatch(r"§ ?\d+", p): continue
            if p.startswith("BIBLIOGRAPHY"): break
            if p.isupper() and len(p) < 90:
                if p in ("INTRODUCTORY",): continue
                if say(cur[1]) > 500: kendi.append(cur); cur = [baslik(p), []]
                elif say(cur[1]) < 20: cur = [baslik(p) if kendi or cur[0] != ad else ad + ": " + baslik(p).split("—")[0], []]
                else: cur[1].append("# " + baslik(p))
            elif len(p.split()) < 9 and not re.search(r"[.!?:;,]$", p): cur[1].append("# " + p)
            else: cur[1].append(p)
        kendi.append(cur); out += [x for x in kendi if say(x[1]) > 250]
    return out
def ses(id, i, n):
    """bölümün ses parçaları: [[dosya, saniye], ...] ve kaydın kapsadığı bölümler"""
    if id not in SES: return None, None
    kl, kalip, ilk, sure, okur, sayfa, es = SES[id]
    if id == "dunyalar": b, c = (1, i + 1) if i < 17 else (2, i - 16); return [[kalip % (b, c), sure[i]]], None
    if es == "gece":
        h = [[x] for x in range(1, 26)] + [[26, 27, 28], [29, 30], [31], [32], [33], [34], [35], [36, 37], [38, 39, 40]]; return [[kalip % x, sure[x]] for x in h[i]], None
    if isinstance(es, str): return [[es[6:], sure[0]]], [1, n]
    if isinstance(es, dict):
        k = next(j for j, g in enumerate(es["grup"]) if i + 1 in g[1]); g = es["grup"][k]; return [[kalip % g[0], sure[k]]], [g[1][0], g[1][-1]]
    if isinstance(es, list):
        o = sum(len(x) for x in es[:i]); return [[kalip % x, sure[(x - 1) if isinstance(x, int) else o + j]] for j, x in enumerate(es[i])], None
    return [[kalip % (i + ilk), sure[i]]], None
SON = re.compile(r"End of (The|the) Project Gutenberg|Transcriber.s Note|^End of the Voyage|JOHN D\. BATTEN|^The Brothers Grimm, Jacob|^THE BROTHERS GRIMM|Typographical errors|^There.s More to Follow|^Printed by|^PRINTED|BALLANTYNE|^\* ?Obvious|^Other books by J\. Sheridan|^HERE ENDS|^THE STORY IS|^Whoever READS|transcriber|^[^a-z]{4,}THESE STORIES|\{pg \d+\}|^MAN OR WOMAN BOY", re.I)
def temizle(b):
    """son bölümün arkasındaki yayıncı ve dizgi notlarını, ilk satırdaki baskı notlarını atar"""
    d = [x for x in b if x[1]]; ps = d[-1][1]
    for i in range(max(1, len(ps) - 60), len(ps)):
        if SON.search(ps[i]): del ps[i:]; break
    while re.match(r"^\[The text is|^THE TURN OF THE SCREW$", d[0][1][0]): del d[0][1][0]
    for x in d: x[1][:] = ["# " + p.rstrip(".") if re.fullmatch(r"[IVX]{1,5}\.?", p) else p for p in x[1]]
    return b
def hepsi():
    for k in K:
        id, g, ad, yazar, yil, tr, raf, t1, t2, kural, o = k
        if len(g) > 1: b = [[o["basliklar"][i], bol(n, kural, o)[0][1]] for i, n in enumerate(g)]
        else:
            b = bol(g[0], kural, o)
            if o.get("basliklar"): b = [[o["basliklar"][0], b[0][1]]]
        yield k, temizle(b)
NOT = {"gatsby": ("Bu baskıda ırkçı sözcük geçen iki cümle yumuşatıldı.", "Two sentences containing racist words were softened in this edition."),
 "vahset": ("Bu baskıda ırkçı bir sözcük değiştirildi.", "One racist word was replaced in this edition."),
 "brown": ("Irkçı sözcük geçen bir öykü alınmadı.", "One story containing a racist word was left out."),
 "ohenry": ("Irkçı sözcük geçen bir öykü alınmadı; Bilgelerin Armağanı rafta ayrı duruyor.", "One story containing racist words was left out; The Gift of the Magi has its own place on the shelf."),
 "dunyatarihi": ("1922'de yazıldı. İnsan ırklarına dair eskimiş görüşlere dayanan bölümler alınmadı.", "Written in 1922. Chapters resting on outdated views about race were left out."),
 "bilim": ("1922'de yazıldı: dili için oku, bilgisi eskimiş olabilir. İnsan ırklarını anlatan bölüm alınmadı.", "Written in 1922: read it for the language, the science has moved on. The chapter on human races was left out.")}
ELLE = {"tavsan": "B1", "sariduvar": "B2", "burgu": "C1", "anilar": "B2", "bilim": "C1", "sogutler": "B2", "magi": "B2"}
def yaz():
    from ortak import LEX, LV, WORD, lemma, bant, yeni_kelimeler
    for w, (l, _) in yeni_kelimeler().items(): LEX.setdefault(w, l)
    os.makedirs(CIKTI + "/kitap", exist_ok=True); memo = {}; dizin = []
    def lv(w):
        k = w.lower()
        if k not in memo: x = lemma(k); memo[k] = x[1] if x else bant(k)
        return memo[k]
    def olc(bolumler):
        c = collections.Counter(); ns = nw = 0
        for ps in bolumler:
            for p in ps:
                for s in re.split(r"(?<=[.!?])[\"”’']?\s+", p):
                    w = WORD.findall(s)
                    if not w: continue
                    ns += 1; nw += len(w)
                    for i, x in enumerate(w):
                        if x[0].isupper() and i and not lemma(x): continue
                        c[lv(x)] += 1
        n = sum(c.values()); cum = [sum(c[l] for l in LV[:i+1]) / n for i in range(6)]
        return cum, 100*(1-cum[2]) + 120*(1-cum[3]) + .32*nw/ns
    import sade
    for id, ad, yazar, yil, tr, raf, t1, t2, metin, dz in sade.KITAP:
        b = [{"h": m[0], "ht": m[1], "p": [x[0] for x in m[2]], "t": [x[1] for x in m[2]]} for m in metin]; cum, _ = olc([x["p"] for x in b])
        json.dump({"id": id, "ad": ad, "yazar": yazar, "yil": yil, "tr": tr, "b": b}, open(f"{CIKTI}/kitap/{id}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        dizin.append({"id": id, "ad": ad, "yazar": yazar, "yil": yil, "tr": tr, "raf": raf, "tt": t1, "te": t2, "lv": dz, "n": sum(say(x["p"]) for x in b), "kap": [round(x*100) for x in cum], "iki": 1, **({"ye": "Turkish folk stories"} if id == "hoca" else {}), "b": [[x["h"], say(x["p"]), 0, x["ht"]] for x in b]})
    for k, b in hepsi():
        id, g, ad, yazar, yil, tr, raf, t1, t2 = k[:9]; B = []
        for i, (h, ps) in enumerate(b):
            if not ps: continue
            a, r = ses(id, i, len(b)); x = {"h": h, "p": ps}
            if a: x["a"] = a
            if r: x["r"] = r
            B.append(x)
        cum, p = olc([x["p"] for x in B]); d = ELLE.get(id) or ("B1" if p <= 21.6 else "B2" if p <= 30.2 else "C1"); s = SES.get(id); o = {"id": id, "ad": ad, "yazar": yazar, "yil": yil, "tr": tr}
        if s: o["ses"] = {"b": A + s[0] + "/", "o": s[4], "s": "https://librivox.org/" + s[5] + "/"}
        if id in NOT: o["not"] = NOT[id]
        o["g"] = g; o["b"] = B; json.dump(o, open(f"{CIKTI}/kitap/{id}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        tek = set(); sn = 0
        for x in B:
            for f in x.get("a", []):
                if f[0] not in tek: tek.add(f[0]); sn += f[1]
        dizin.append({"id": id, "ad": ad, "yazar": yazar, "yil": yil, "tr": tr, "raf": raf, "tt": t1, "te": t2, "lv": d, "n": sum(say(x["p"]) for x in B), "kap": [round(x*100) for x in cum], "sn": sn, "p": round(p, 1), "b": [[x["h"], say(x["p"]), sum(f[1] for f in x.get("a", []))] for x in B]})
    json.dump({"v": 1, "k": dizin}, open(CIKTI + "/kitaplik.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(dizin), "kitap", sum(len(x["b"]) for x in dizin), "bölüm", sum(x["n"] for x in dizin), "kelime", round(sum(x.get("sn", 0) for x in dizin) / 3600), "saat ses", collections.Counter(x["lv"] for x in dizin))
if __name__ == "__main__": yaz()
