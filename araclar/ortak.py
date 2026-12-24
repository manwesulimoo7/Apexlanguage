"""Ortak: düzey sözlüğü, biçim çözümleme. VERI ortam değişkeni ham veri klasörünü gösterir."""
import json,re,gzip,collections,os
VERI=os.environ["VERI"]+"/"
LV=["A1","A2","B1","B2","C1","C2"]; RANK={l:i for i,l in enumerate(LV)}
E=VERI+"langle-en-2026.1214.0/package/"; T=VERI+"langle-en-tr-2026.1223.0/package/"; F=VERI+"langle-en-defs-2026.1223.0/package/"
load=lambda p:json.load(open(p,encoding="utf-8"))
def trdict():
    d={}; [d.update(load(T+f)) for f in ("dict-1.json","dict-2.json")]; return d
def endict():
    d={}; [d.update(load(F+f"dict-{i}.json")) for i in range(1,10)]; return d
LEM=load(E+"lemmas.json"); IPA=load(E+"ipa.json"); POS=load(E+"pos.json"); FREQ={w:i for i,w in enumerate(load(E+"freq.json"))}; CONTR=load(E+"contractions.json")
LEX=load(VERI+"lex.json")
FUNC=set("a an the i me my mine myself we us our ours ourselves you your yours yourself yourselves he him his himself she her hers herself it its itself they them their theirs themselves this that these those who whom whose what which where when why how and or but nor so if because although though while whereas unless until till than then as of to in on at by for with from into onto out off up down over under above below between among through during before after about around against without within along across behind beside beyond near since is am are was were be been being do does did done doing have has had having will would can could may might must shall should ought not no yes there here very too also just only even still again ever never always often some any every each all both either neither none few many much more most less least other another such same own one two three four five six seven eight nine ten first second third last next oh ok okay mr mrs ms dr".split())
WORD=re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)?")
def lemma(w):
    """biçim -> (sözlük biçimi, düzey) ; en kolay düzey seçilir"""
    w=w.lower().replace("’","'")
    if w in FUNC: return w,"A1"
    if "'" in w:
        b={"ca":"can","wo":"will","sha":"shall","ai":"be"}.get(w[:-3],w[:-3]) if w.endswith("n't") else w.split("'")[0]
        if b in FUNC or w in CONTR or w.endswith(("n't","'ll","'re","'ve","'d","'m")): return b,"A1"
        w=b
        if w in FUNC: return w,"A1"
    best=None
    c=[w]; l=LEM.get(w); 
    if l: c+= l if isinstance(l,list) else [l]
    for x in c:
        if x in FUNC: return x,"A1"
        v=LEX.get(x)
        if v and (best is None or RANK[v]<RANK[best[1]]): best=(x,v)
    return best
import csv
def yeni_kelimeler():
    """Octanove C1/C2 listesinden, elimizde olmayan ve Türkçesi bulunanlar"""
    D=trdict(); Y={}
    for r in csv.DictReader(open(VERI+"oct.csv",encoding="utf-8")):
        w=r["headword"].strip().lower()
        if re.fullmatch(r"[a-z]+(?:-[a-z]+)*",w) and w not in LEX and w not in FUNC and w in D: Y.setdefault(w,(r["CEFR"],r["pos"]))
    return Y
def bant(w):
    """Listede olmayan kelimenin yaklaşık düzeyi: sıklık sırasından"""
    l=LEM.get(w); c=[w]+([l] if isinstance(l,str) else list(l or [])); r=min([FREQ.get(x,10**6) for x in c]); return "A2" if r<1500 else "B1" if r<3000 else "B2" if r<6000 else "C1" if r<12000 else "C2"
