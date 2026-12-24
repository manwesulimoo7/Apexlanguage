"""Tatoeba İngilizce–Türkçe cümlelerini temizler, düzeyler, çeviriyi sözlükle sınar.
Çıktı: kaynak/cumle/<DÜZEY>-<n>.json (alıştırma bankası) ve VERI/cumle.pkl (sözlük örnekleri için)"""
import pickle,random,sys
from ortak import *
D=trdict(); Y=yeni_kelimeler()
for w,(l,_) in Y.items(): LEX.setdefault(w,l)
KOK=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","kaynak")
BAD=re.compile(r"\b(sex\w*|rap(e|ed|ist|ing)|nud(e|ity)|naked|breasts?|penis|vagina|condom\w*|prostitut\w*|whores?|sluts?|bitch\w*|bastards?|fuck\w*|shit\w*|damn\w*|ass(es|hole\w*)?|crap|piss\w*|porn\w*|orgasm|erect\w*|virgin\w*|pregnan\w*|abort\w*|masturbat\w*|gay|gays|lesbian\w*|homosexual\w*|transgender|hitler|nazis?|fascis\w*|jew|jews|jewish|muslims?|islam\w*|christians?|catholics?|hindus?|atheis\w*|allah|god|jesus|quran|koran|bible|arabs?|kurd\w*|armenian\w*|greeks?|israel\w*|palestin\w*|algeria\w*|berber\w*|kabyl\w*|turks?|erdogan|trump|putin|obama|clinton|suicid\w*|kill\w*|murder\w*|corpse\w*|dead|died|dies|die|dying|death|hang(ed)? (him|her|my)self|stab\w*|strangl\w*|shoot\w*|shot|guns?|bombs?|terroris\w*|drugs?|cocaine|heroin|marijuana|cannabis|weed|opium|drunk\w*|hell|nigger\w*|negro\w*|slaves?|slavery|retard\w*|idiots?|stupid|moron\w*|ugly|fat|cancer|aids|hiv|torture\w*|execut(ed|ion)|genocide|racis\w*|immigrants?|illegal|bloody|blood|urine|vomit\w*|toilet|diarrh\w*|underwear|panties|bra|kiss\w*|sleep with|slept with|make love|made love|in bed with|mistress|cheat(ed|ing)? on|brothel|pervert\w*|molest\w*|abus\w*|harass\w*|kidnap\w*|pig|communis\w*)\b",re.I)
BADTR=re.compile(r"\b(sik\w*|orospu\w*|piç\w*|göt\w*|bok\w*|seks\w*|tecavüz\w*|kaltak\w*|çıplak\w*|gavur\w*|kahrolası|lanet\w*|siktir\w*|fahişe\w*|allah\w*)\b",re.I)
NAMES=set("tom mary john boston australia australian french france german germany japan japanese paris london english england america american canada china chinese italy italian spain spanish europe tokyo new york monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december bob alice jim ken christmas internet turkish turkey".split())
def trstems(m):
    out=[]
    for p in re.split(r"[;,/()]",m.lower().replace("i̇","i")):
        for t in p.split():
            t=re.sub(r"(mak|mek)$","",t)
            if len(t)<3 or t in ("bir","ile","için","olan","olmak","etmek","yapmak","şey","olma","çok","daha","kadar","gibi"): continue
            out.append(t[:-1] if len(t)>4 and t[-1] in "pçtkğgbcd" else t)
    return out
STEM={}
def stems(w):
    if w not in STEM:
        e=D.get(w); STEM[w]=tuple(dict.fromkeys(s for x in (e[0] if e else []) for s in trstems(x[1])))[:14]
    return STEM[w]
tl=lambda s:s.replace("İ","i").replace("I","ı").lower()
trtok=lambda s:re.findall(r"[a-zçğıöşüâîû]+",tl(s))
def oku():
    pairs=collections.OrderedDict()
    for f in ("tatoeba-dev-v2023-09-26.txt.gz","tatoeba-test-v2023-09-26.txt.gz"):
        for l in gzip.open(VERI+f,"rt",encoding="utf-8"):
            r=l.rstrip("\n").split("\t")
            if len(r)==4 and r[0]=="eng" and r[1]=="tur": pairs.setdefault(r[2].strip().replace("’","'"),[]).append(r[3].strip().replace("’","'"))
    return pairs
def sozlukte(w):
    w=w.lower()
    if w in D: return w
    l=LEM.get(w); l=l if isinstance(l,list) else [l] if l else []
    return next((x for x in l if x in D),None)
def isle():
    """(en, tr, uyum, düzey, sözler, tom, uzunluk, listede olmayan tek kelime | None)"""
    out=[]; sr=collections.Counter()
    for en,trs in oku().items():
        n=len(en.split())
        if n<3 or n>18: sr["uzunluk"]+=1; continue
        if not re.fullmatch(r"[A-Z][A-Za-z' ,;:\-\"]*[A-Za-z\"][.?!]\"?(?: [A-Z][A-Za-z' ,;:\-]*[.?!])?",en): sr["biçim"]+=1; continue
        if BAD.search(en) or any(BADTR.search(t) for t in trs): sr["uygunsuz"]+=1; continue
        lem=[]; ozel=0; yab=[]
        for i,w in enumerate(WORD.findall(en)):
            x=lemma(w)
            if x: lem.append(x); continue
            if w.lower() in NAMES: ozel+=1; continue
            yab.append((i,w))
        if ozel>2 or len(yab)>1: sr["bilinmeyen kelime"]+=1; continue
        y=None
        if yab:
            i,w=yab[0]; y=sozlukte(w)
            if not y or w[0].isupper(): sr["bilinmeyen kelime"]+=1; continue
            lem.append((y,"C2"))
        content=[l for l,v in lem if l not in FUNC and stems(l)]; best=None
        for t in dict.fromkeys(trs):
            m=len(t.split())
            if m<1 or m>n*1.6+2 or m<n*0.28: continue
            tk=trtok(t); hit=sum(any(k.startswith(s) for k in tk for s in stems(c)) for c in content); sc=hit/len(content) if content else .6
            if best is None or sc>best[0]: best=(sc,t)
        if not best: sr["çeviri"]+=1; continue
        out.append((en,best[1],round(best[0],2),max(RANK[v] for _,v in lem) if lem else 0,tuple(l for l,_ in lem),1 if re.search(r"\b(Tom|Mary)\b",en) else 0,n,y))
    return out,sr
def banka(S):
    rnd=random.Random(20261224); hedef={0:22000,1:26000,2:26000,3:26000,4:12000,5:3000}; sec={i:[] for i in range(6)}; gor=collections.Counter(); bas=collections.Counter(); kel=collections.Counter()
    A=[s for s in S if not s[7] and s[2]>=.6 and 4<=s[6]<=14 and not (s[5] and rnd.random()<.93)]
    rnd.shuffle(A); A.sort(key=lambda s:-(s[2]+.15*(6<=s[6]<=11)-.1*s[5]+rnd.random()*.35))
    for s in A:
        L=s[3]
        if len(sec[L])>=hedef[L]: continue
        ic=frozenset(w for w in s[4] if w not in FUNC)
        if not ic or gor[ic]>=1: continue
        b=" ".join(s[0].lower().split()[:3])
        if bas[(L,b)]>=60: continue
        zor=[w for w in ic if RANK.get(LEX.get(w),0)==L]
        if L>0 and zor and min(kel[w] for w in zor)>=160: continue
        gor[ic]+=1; bas[(L,b)]+=1
        for w in zor: kel[w]+=1
        sec[L].append((s[0],s[1]))
    return sec
if __name__=="__main__":
    S,sr=isle(); pickle.dump(S,open(VERI+"cumle.pkl","wb")); print("temiz",len(S),dict(sr))
    sec=banka(S); os.makedirs(KOK+"/cumle",exist_ok=True); [os.remove(KOK+"/cumle/"+f) for f in os.listdir(KOK+"/cumle")]; B=1000; say={}
    rnd=random.Random(7)
    for i,l in enumerate(LV):
        x=sec[i]; rnd.shuffle(x); n=(len(x)+B-1)//B; say[l]=len(x)
        for k in range(n): json.dump(x[k*B:(k+1)*B],open(f"{KOK}/cumle/{l}-{k}.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
    json.dump({"n":say,"b":B},open(KOK+"/cumle/dizin.json","w")); print("banka",say,sum(say.values()))
    for i,l in enumerate(LV): print("==",l); [print("  ",a,"|",b) for a,b in sec[i][:9]]
