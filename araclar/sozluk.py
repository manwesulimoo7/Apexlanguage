"""Sözlüğü kurar: kaynak/sozluk/ozet.tsv (kelime, kısa anlam, düzey) + kaynak/sozluk/<iki harf>.json (ayrıntı)"""
import pickle,sys,math,glob
from cumle import *
S=pickle.load(open(VERI+"cumle.pkl","rb")); G=endict(); VOC=json.load(open(VERI+"vocab.json"))
KABA=re.compile(r"^(fuck\w*|cunt\w*|nigg\w*|faggot\w*|fag|dyke|kike|spic|wop|chink|gook|wetback|coon|tranny|retard|slut\w*|whore\w*|cock|dick(head)?|pussy|twat|wank\w*|bollocks|arse(hole)?|ass(hole)?|shit\w*|bullshit|motherfuck\w*|bitch\w*|bastard|tits?|titty|jizz|cum|blowjob|handjob|dildo|porn\w*|jerk off|piss off|screw you|son of a bitch|negro|darky|raghead|paki|camel toe|circle jerk|cocksuck\w*|butt ?plug|gangbang|milf|bukkake|deepthroat|clit\w*|boner|hard-on|horny|smut|skank|hooker|ladyboy|shemale)$",re.I)
KTR=re.compile(r"(\bsik|\bsikiş|orospu|\bpiç\b|\bgöt\b|\bgötü|\bbok\b|\bboku|\bamcık|\bam\b|\byarak\b|\byarrak|\btaşak|\bdüdükle|\bbecermek|ibne|kaltak|kahpe|zenci|gavur|\bmemeler\b|31 çek|otuz bir)",re.I)
PT={"noun":"n.","verb":"v.","adjective":"adj.","adverb":"adv.","preposition":"prep.","conjunction":"conj.","pronoun":"pron.","interjection":"int.","determiner":"det.","numeral":"num.","phrase":"phr.","proper noun":"n.","article":"det.","particle":"part."}
kis=lambda p:PT.get(p,(p[:4]+".") if p else "")
def tur(p):
    """sözcük listemizdeki tür yazımını tek biçime getirir: "adj" -> "adj." """
    return ", ".join(x.strip().rstrip(".")+"." for x in p.split(",") if x.strip())
mad=lambda t:[y.strip() for y in re.split(r"[,;]",t) if y.strip()]
def anlam(w):
    """temiz anlam satırları: [[tür, Türkçe, kısa açıklama?], ...]"""
    o=[]
    for x in (D.get(w) or [[]])[0]:
        t=[y.strip() for y in x[1].split(",") if y.strip() and not KTR.search(y)]
        if not t: continue
        r=[kis(x[0]),", ".join(dict.fromkeys(t))]
        if len(x)>2 and x[2] and not KABA.search(x[2]) and not BAD.search(x[2]): r.append(x[2])
        o.append(r)
    return o
VT=collections.defaultdict(list)
for v in VOC: VT[v["w"].lower()].append((v.get("pos",""),v["tr"],v["lv"],v["ex"]))
# --- WordNet
W=VERI+"wn/package/dict/"; PS={"n":"noun","v":"verb","a":"adj","r":"adv"}; SYN={}; GLO={}
for p,f in PS.items():
    for l in open(W+"data."+f,encoding="utf-8"):
        if l[0]==" ": continue
        a=l.split("|")[0].split(); n=int(a[3],16); ws=[a[4+2*i].replace("_"," ").split("(")[0] for i in range(n)]; k=4+2*n; pc=int(a[k]); pt=[(a[k+1+4*j],a[k+2+4*j],"a" if a[k+3+4*j]=="s" else a[k+3+4*j],a[k+4+4*j]) for j in range(pc)]; SYN[(p,a[0])]=(ws,pt); GLO[(p,a[0])]=re.split(r";\s*[\"`]",l.split("|")[1])[0].strip().rstrip(";:")
IDX=collections.defaultdict(list)
for l in open(W+"index.sense",encoding="utf-8"):
    s,off,no,tag=l.split(); lem,rest=s.split("%"); p={"1":"n","2":"v","3":"a","4":"r","5":"a"}[rest[0]]; IDX[lem.replace("_"," ")].append((-int(tag),int(no),p,off))
fr=lambda w:FREQ.get(w,10**6)
def tanim(w):
    """en sık anlamlar önce, en çok üç tanım"""
    o=[]; L=sorted(IDX.get(w,[])); en=-L[0][0] if L else 0
    for tag,no,p,off in L:
        g=GLO[(p,off)]
        if len(o)>=3 or (len(o)>=1 and en>=8 and -tag<en*.08) or BAD.search(g) or KABA.search(g): continue
        o.append([{"n":"n.","v":"v.","a":"adj.","r":"adv."}[p],g])
    return o
ort=lambda a,b:any(x.startswith(y) or y.startswith(x) for x in stems(a) for y in stems(b))
def iliski(w):
    s=[];z=[];f=[]; L=sorted(IDX.get(w,[]))
    for k,(tag,no,p,off) in enumerate(L):
        ws,pt=SYN[(p,off)]; me=next((i for i,x in enumerate(ws) if x.lower()==w),0)+1
        if k<3 or -tag>=5: s+=[x for x in ws if x.lower()!=w]
        for t,o,pp,st in pt:
            if (pp,o) not in SYN: continue
            a,b=int(st[:2],16),int(st[2:],16)
            if a not in (0,me): continue
            tw=SYN[(pp,o)][0]
            if t=="!" and k<5: z.append(tw[b-1] if b else tw[0])
            elif t=="+" and b: f.append(tw[b-1])
            elif t=="&" and k<2 and p=="a": s+=[x for x in tw[:1]]
    ok=lambda x:x[:1].islower() and not KABA.search(x) and (x in D or fr(x)<20000)
    s=[x for x in dict.fromkeys(s) if ok(x)]; s=[x for x in s if ort(w,x)] or ([] if fr(w)<4000 else s[:2]); s.sort(key=lambda x:0 if fr(x)<9000 else 1)
    n=max(3,min(len(w),6)-1); f=[x for x in dict.fromkeys(f) if ok(x) and x!=w and x[:n]==w[:n]]; f.sort(key=fr)
    return s[:6],[x for x in dict.fromkeys(z) if ok(x)][:3],f[:6]
# --- örnek cümle
idx=collections.defaultdict(list)
for i,s in enumerate(S):
    for w in set(s[4]): idx[w].append(i)
isk=lambda s:frozenset(w for w in s[4] if w not in FUNC)
def ornek(w,k):
    lv=RANK.get(LEX.get(w),5); st=stems(w); c=[]
    for i in idx.get(w,()):
        en,tr,sc,top,lem,tom,n,y=S[i]; oth=max([RANK[LEX.get(x,"A1")] for x in lem if x!=w] or [0]); own=any(t.startswith(x) for t in trtok(tr) for x in st) if st else sc>=.7
        c.append(((3 if own else 0)+2*sc-1.1*max(0,oth-lv)-.15*max(0,oth-lv+1)-(.9 if tom else 0)-(.12*abs(n-9) if n<7 or n>13 else 0)+(.25 if oth<lv else 0),i))
    c.sort(key=lambda x:(-x[0],x[1])); out=[];seen=[]
    for q,i in c:
        sk=isk(S[i])
        if any(len(sk&x)>=max(2,.6*len(sk|x)) for x in seen): continue
        if q<2.2 and len(out)>=2 or q<1.4: break
        out.append(i); seen.append(sk)
        if len(out)>=k: break
    return [[S[i][0],S[i][1]] for i in out]
# --- eşdizim: Tatoeba'nın tüm İngilizce cümlelerinden
def esdizim():
    pos=lambda w:POS.get(w) or []
    P=lambda w,t:any(x.startswith(t) for x in (pos(w) if isinstance(pos(w),list) else [pos(w)]))
    DET=set("a an the my your his her our their its some any no this that these those".split()); ZAMAN=set("today tomorrow yesterday morning afternoon evening night tonight day week month year hour minute monday tuesday wednesday thursday friday saturday sunday time summer winter spring autumn weekend lot anyone anything something everything nothing someone everyone home".split())
    PRE=set("of to in on at for with from by about into over after against up down out off away through under between".split())
    uni=collections.Counter(); big=collections.Counter(); yuz=collections.defaultdict(collections.Counter); N=0
    lm=lambda w:(lemma(w) or (sozlukte(w) or w,))[0]
    cc={}
    for s in S:
        T=[w.lower() for w in WORD.findall(s[0])]; Lm=[cc.setdefault(w,lm(w)) if w not in cc else cc[w] for w in T]; N+=len(T); uni.update(Lm)
        for i in range(len(T)-1):
            a=Lm[i]; j=i+1; det=""
            if T[j] in DET and j+1<len(T): det=T[j]; j+=1
            b=Lm[j]
            if a in FUNC and a not in ("have","do"): continue
            if a in LEX and P(a,"verb") and a not in ("be","is","can","will","do") and b not in FUNC and b not in ZAMAN and P(b,"noun") and (b in D) and not (T[j].endswith("ed") and T[j]!=b):
                if not det and re.search(r"(ed|en|wn|lt|pt|ing)$",T[i]) and T[i]!=a:
                    if T[i].endswith("ed") and i and T[i-1] in DET|{"is","are","was","were","of","in","with"}: big[("an",a,b)]+=1; yuz[("an",a,b)][T[i]+" "+T[j]]+=1
                else: big[("vn",a,b)]+=1; yuz[("vn",a,b)][a+" "+((det if det not in ("a","an") else "an" if T[j][0] in "aeiou" else "a")+" " if det else "")+T[j]]+=1
            if not det and b not in FUNC and b not in ZAMAN and T[i] not in ("own","sure","next","last","many") and T[i]==a and P(a,"adj") and P(b,"noun") and a not in FUNC and b in D: big[("an",a,b)]+=1; yuz[("an",a,b)][T[i]+" "+T[j]]+=1
            if not det and b in PRE and a not in FUNC: big[("pr",a,b)]+=1; yuz[("pr",a,b)][a+" "+b]+=1
            if not det and P(a,"adv") and T[i].endswith("ly") and P(b,"adj") and b not in FUNC: big[("aa",a,b)]+=1; yuz[("aa",a,b)][T[i]+" "+T[j]]+=1
    out=collections.defaultdict(list)
    for (t,a,b),n in big.items():
        if n<(12 if t=="pr" else 4): continue
        pmi=math.log2(n*N/(uni[a]*uni[b])); es=3.2 if t=="pr" else 3.4
        if pmi<es or (t=="pr" and n<.06*uni[a]): continue
        y=yuz[(t,a,b)].most_common(1)[0][0]; sk=pmi*math.log2(1+n)
        if t!="pr": out[b].append((sk,y))
        out[a].append((sk,y))
    r={}
    for w,l in out.items():
        l.sort(reverse=True); g=[]; hv=set()
        for sk,y in l:
            k=" ".join(x for x in y.split() if x not in("a","an","the"))
            if k in hv: continue
            hv.add(k); g.append(y)
            if len(g)>=6: break
        r[w]=g
    return r
# --- kitap alıntıları
def alinti():
    A=collections.defaultdict(list); say=collections.Counter()
    dz=json.load(open(KOK+"/kitaplik.json"))["k"]
    for bk in dz:
        if bk.get("iki"): continue
        d=json.load(open(f"{KOK}/kitap/{bk['id']}.json"))
        for bi,b in enumerate(d["b"]):
            for pi,p in enumerate(b["p"]):
                for w in WORD.findall(p):
                    x=lemma(w)
                    if x: say[x[0]]+=1
                if "\n" in p: continue
                for s in re.split(r"(?<=[.!?])(?<!Mr\.)(?<!Mrs\.)(?<!Dr\.)(?<!St\.)(?<!Ms\.)\s+(?=[A-Z])",p):
                    if s.count('"')%2 or s.count("“")!=s.count("”") or not re.match(r"[A-Z“\"]",s) or not re.search(r"[.!?][”\"]?$",s): continue
                    T=WORD.findall(s)
                    if not 7<=len(T)<=24 or BAD.search(s): continue
                    z=[]; ok=0
                    for w in T:
                        x=lemma(w)
                        if x: z.append(x)
                        else: ok+=1
                    if ok>2: continue
                    top=[RANK[v] for _,v in z]
                    for w in set(l for l,_ in z):
                        if w in FUNC or w not in LEX: continue
                        r=RANK[LEX[w]]; o=sorted(top)[-2] if len(top)>1 else 0; A[w].append((-(max(0,o-r)*1.0+ok*.8+abs(len(T)-14)*.06),bk["id"],bi,pi,s))
    R={}
    for w,l in A.items():
        l.sort(key=lambda x:(-x[0],x[1],x[2],x[3])); g=[]; hv=set()
        for q,i,b,p,s in l:
            if i in hv: continue
            hv.add(i); g.append([i,b,p,s])
            if len(g)>=3: break
        R[w]=(say[w],g)
    return R
def ek():
    """ek_sozluk.txt: kaynak sözlükte olmayan kelimeler (YENI) ve eski kitaplardaki anlamlar (ESKI)"""
    Y={}; E={}; b=""
    for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"ek_sozluk.txt"),encoding="utf-8"):
        l=l.strip()
        if not l or l[0]=="#": continue
        if l[0]=="[": b=l[1:-1]; continue
        w,t=l.split("=",1)
        if b=="eski": p,t=t.split(":",1); E[w]=(p,t.lstrip("!"),t[0]=="!")
        else: Y[w]=[kis(b) if b!="phrase" else "",t]
    return Y,E
def kisalt(ls,n=60):
    """özet satırı: kelimeyi ortadan bölmeden, virgülden keserek"""
    o=[]
    for x in dict.fromkeys(ls):
        if o and len(", ".join(o+[x]))>n: break
        o.append(x)
    r=", ".join(o); return r if len(r)<=n+20 else r[:n].rsplit(" ",1)[0]
def main():
    YENI,ESKI=ek()
    C=esdizim(); print("eşdizim",len(C)); AL=alinti(); print("alıntı",len(AL)); 
    os.makedirs(KOK+"/sozluk",exist_ok=True); [os.remove(f) for f in glob.glob(KOK+"/sozluk/*")]
    keys=sorted(set(w for w in D if not KABA.search(w) and re.fullmatch(r"[A-Za-z][A-Za-z '\-.]*",w))|set(VT)|set(YENI)); P=collections.defaultdict(dict); oz=[]; st=collections.Counter()
    NOTU=re.compile(r"(fiilinin|eyleminin|sözcüğünün|kelimesinin|sözünün).*(kip|çekim|hâl|hal|çoğul|biçim|zaman|ortac)|çoğulu",re.I)
    def bicim(w):
        """kendi başına madde değil, başka kelimenin çekimi mi? (went, mice) -> özet dosyasında köke yönlenir"""
        l=LEM.get(w); l=[x for x in (l if isinstance(l,list) else [l] if l else []) if x!=w and x in D]
        if not l or w in LEX or w in VT or w in ESKI: return False
        return bool(NOTU.search(" ".join(x[1] for x in D[w][0]))) or not re.search(r"(ed|ing|er|est|s|ly)$",w)
    for w in keys:
        if w not in YENI and bicim(w): st["çekim"]+=1; continue
        t=anlam(w) if not KABA.search(w) else []; v=VT.get(w)
        if w in YENI and not t and not v: t=[YENI[w]]; st["ek"]+=1
        if v: t=[[tur(p),tr] for p,tr,lv,ex in v]+t
        gor=set(); y=[]
        for x in t:  # aynı karşılığı iki kez gösterme
            m=[z for z in mad(x[1]) if tl(z) not in gor]
            if not m: continue
            gor|={tl(z) for z in m}; y.append([x[0],", ".join(m)]+x[2:])
        t=y
        if not t: continue
        t=t[:7]
        if w in ESKI: p,m,once=ESKI[w]; t.insert(0 if once else min(2,len(t)),[p,m,"",1]); st["eski anlam"]+=1
        lw=w.lower(); e={}
        if IPA.get(w): i=IPA[w]; e["i"]=(i[0] if isinstance(i,list) else i).strip("/[]").replace("ɹ","r").replace("ɡ","g")
        e["t"]=t
        df=[[kis(x[0]),x[1]] for x in (G.get(w) or []) if len(x)>1 and isinstance(x[1],str) and not BAD.search(x[1]) and not KABA.search(x[1])][:3]
        df=tanim(w) or df
        if df: e["d"]=df
        o=ornek(w,8 if w in LEX else 4)
        if o: e["e"]=o; st["örnekli"]+=1; st["örnek"]+=len(o)
        s,z,f=iliski(w)
        if s: e["s"]=s
        if z: e["z"]=z
        if f: e["f"]=f
        if w in C: e["c"]=C[w]; st["eşdizimli"]+=1
        if w in AL: n,g=AL[w]; e["k"]=g; e["kn"]=n; st["alıntılı"]+=1
        lv="A1" if w in FUNC else LEX.get(w); kod=str(RANK[lv]+1) if lv else "abcdef"[RANK[bant(lw)]]
        if lv: e["l"]=lv
        q=re.sub(r"[^a-z]","",lw)[:2] or "xx"; P[q][w]=e; oz.append(f"{w}\t{kisalt([y.strip() for x in [x for x in t if len(x)<4 or x is t[0]][:3] for y in x[1].split(',')[:2]])}\t{kod}")
    for q,d in P.items(): json.dump(d,open(f"{KOK}/sozluk/{q}.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
    open(KOK+"/sozluk/ozet.tsv","w",encoding="utf-8").write("\n".join(oz)); print("madde",len(oz),"parça",len(P),dict(st))
if __name__=="__main__": main()
