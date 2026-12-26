"""Bölümlü denemeleri (IELTS, TOEFL) metinden JSON'a çevirir ve denetler. derle.py çağırır.

Metin biçimi (ielts-*.txt, toefl-*.txt):
  @ kimlik | SINAV | tür | ad | süre (sn) | bicim=IELTS Academic 2026
  ## bölüm adı | başlık [| kisa]          yeni bölüm (kisa: günlük metin, soruların üstünde durur)
  . paragraf       A. harfli paragraf     okuma metni
  ~ W=f1 M=m1      W: konuşulan satır     ses (bölümün ya da, #G'den sonraysa, o soru grubunun)
  #G tür | yönerge | Türkçe yönerge [| ad]     tür: tfng ynng mcq match fill harf dizi
  / liste satırı                          match için seçenek listesi (A, B, C … sırasıyla)
  ? soru           s f1 | cümle           soru kökü; s: yalnız o soruya ait ses
  * doğru   - yanlış | gerekçe | reason   mcq seçenekleri (yerleri denge için derlerken dağıtılır; ! ile başlayan soru dağıtılmaz)
  = yanıt / kabul edilen başka yazım      tfng ynng: T F NG Y N · match: listedeki harf · fill: yazılacak yanıt · dizi: tam cümle / kurulabilen başka doğru cümle
  o parça / parça / parça   o+ fazla      dizi (Build a Sentence) parçaları, doğru sırayla
  o! parça / parça                        parçaların ekrandaki sırası (yazılmazsa derlerken karıştırılır)
  h kelime | anlam | meaning              harf (Complete the Words) sözlüğü
  e açıklama   n explanation   k kanıt // kanıt   t beceri   d ders kimliği
Kanıt, okuma metninde ya da konuşmada harfi harfine geçmelidir; fill yanıtı da öyle.
"""
import re,os,random,collections
TUR={"tfng","ynng","mcq","match","fill","harf","dizi"}
SOZ=lambda s:re.findall(r"[A-Za-z0-9'’]+",s)
def harfle(govde,anlam,yer):
    """ETS kuralı: ilk cümle tam kalır; sonra her ikinci kelimenin ikinci yarısı silinir; metin başına 10 kelime."""
    i=re.search(r"[.!?]\s",govde).end(); bas,g=govde[:i],govde[i:]; par=re.split(r"([A-Za-z]+(?:-[A-Za-z]+)*)",g); s=[]; n=0; cik=[]
    for k,x in enumerate(par):
        if k%2==0: cik.append(x); continue
        n+=1; uygun=len(x)>1 and "-" not in x and not (x[0].isupper() and k>1 and not re.search(r"[.!?]\s*$",par[k-1]))
        if len(s)<10 and n%2==0:
            if uygun:
                al=len(x)//2; onc,son=x[:al],x[al:]; c=" ".join(re.sub(r"\s+"," ","".join(par[max(0,k-4):k])).split()[-3:]); sn=" ".join(re.sub(r"\s+"," ","".join(par[k+1:k+5])).split()[:3])
                a=anlam.get(x.lower()); assert a,(yer,"anlamı yazılmamış",x)
                s.append({"q":f"… {c} {onc}____ {sn} …".replace("  "," "),"on":onc,"a":son,"e":f"{x.lower()}: {a[0]}","n":f"{x.lower()}: {a[1]}"}); cik.append("{%d}"%(len(s)-1)); continue
            n-=1
        cik.append(x)
    assert len(s)==10,(yer,len(s)); return bas+"".join(cik),s
def oku(f):
    ad=os.path.basename(f); d=b=g=q=None; kim=None
    for no,l in enumerate(open(f,encoding="utf-8"),1):
        l=l.rstrip("\n"); yer=f"{ad}:{no}"
        if not l.strip() or l.startswith("//"): continue
        if l.startswith("@ "):
            a=[x.strip() for x in l[2:].split("|")]; d={"id":a[0],"sinav":a[1],"tur":a[2],"ad":a[3],"sure":int(a[4])}
            for e in a[5:]: k,v=e.split("=",1); d[k.strip()]=v.strip()
            d["bolum"]=[]; continue
        if l.startswith("## "):
            a=[x.strip() for x in l[3:].split("|")]; b={"ad":a[0],"baslik":a[1]}; g=q=kim=None
            if "kisa" in a[2:]: b["kisa"]=1
            d["bolum"].append(b); b["g"]=[]; continue
        if l.startswith("#G "):
            a=[x.strip() for x in l[3:].split("|")]; assert a[0] in TUR,(yer,a[0]); g={"tur":a[0],"y":a[1],"yt":a[2],"s":[]}; q=None
            if len(a)>3: g["ad"]=a[3]
            b["g"].append(g); continue
        m=re.match(r"([A-Z]?)\. (.+)",l)
        if m and q is None:
            if g is not None and g["tur"]=="harf": g["_m"]=m[2].strip(); g["_h"]={}
            else: b.setdefault("p",[]).append([m[1],m[2].strip()])
            continue
        if l.startswith("~ "): hedef=g if g is not None else b; hedef["kim"]=dict(x.split("=") for x in l[2:].split()); hedef["ses"]=[]; q=None; continue
        m=re.match(r"([A-Z]): (.+)",l)
        if m: hedef=g if g is not None else b; assert m[1] in hedef["kim"],yer; hedef["ses"].append([m[1],m[2].strip()]); continue
        if l.startswith("/ "): g.setdefault("sec",[]).append("ABCDEFGHIJKLMNOP"[len(g.get("sec",[]))]+"  "+l[2:].strip() if not re.match(r"[ivx]+ ",l[2:]) else l[2:].strip()); continue
        if l.startswith("h "): w,tr,en=[x.strip() for x in l[2:].split("|")]; g["_h"][w.lower()]=(tr,en); continue
        if l in("?","!") or l.startswith("? ") or l.startswith("! "): q={"q":l[2:].strip(),"_yer":yer,"_sabit":l[0]=="!"}; g["s"].append(q); continue
        assert q is not None,(yer,l[:50])
        if l.startswith("s "): sp,x=l[2:].split("|",1); q["ses"]=[[sp.strip(),x.strip()]]; continue
        if l.startswith("* "): assert "_a" not in q,yer; q["_a"]=len(q.setdefault("_o",[])); q["_o"].append((l[2:].strip(),None)); continue
        if l.startswith("- "): a=[x.strip() for x in l[2:].split("|")]; q.setdefault("_o",[]).append((a[0],a[1:3] if len(a)>2 else None)); continue
        if l.startswith("= "): q["a"]=l[2:].strip(); continue
        if l.startswith("o+ "): q["_f"]=[x.strip() for x in l[3:].split(" / ")]; continue
        if l.startswith("o! "): q["_s"]=[x.strip() for x in l[3:].split(" / ")]; continue
        if l.startswith("o "): q["_p"]=[x.strip() for x in l[2:].split(" / ")]; continue
        m=re.match(r"([entkd]) (.+)",l); assert m,(yer,"anlaşılmayan satır",l[:60]); q[m[1]]=[x.strip() for x in m[2].split("//")] if m[1]=="k" else m[2].strip()
    return bitir(d)
def bitir(d):
    zar=random.Random(d["id"]); mcq=[(g,q) for b in d["bolum"] for g in b["g"] if g["tur"]=="mcq" for q in g["s"]]
    if mcq:   # doğru seçeneğin yeri: dengeli ve art arda üçten fazla aynı harf yok
        ns=[len(q["_o"]) for g,q in mcq]
        for _ in range(5000):
            hedef=[]; torba=[]
            for n in ns:
                if not [x for x in torba if x<n]: torba+=zar.sample(range(n),n)
                x=next(x for x in torba if x<n); torba.remove(x); hedef.append(x)
            if all(len(set(hedef[i:i+4]))>1 for i in range(len(hedef)-3)): break
        for (g,q),h in zip(mcq,hedef):
            dogru=q["_o"][q["_a"]]; o=[x for i,x in enumerate(q["_o"]) if i!=q["_a"]]
            if not q["_sabit"]: o.insert(h,dogru)
            else: o=q["_o"]; h=q["_a"]
            q["o"]=[x[0] for x in o]; q["a"]=h; x={str(i):v for i,(_,v) in enumerate(o) if v}
            if x: q["x"]=x
    for b in d["bolum"]:
        for g in b["g"]:
            if g["tur"]=="harf": g["m"],g["s"]=harfle(g.pop("_m"),g.pop("_h"),(d["id"],g.get("ad")))
            for q in g["s"]:
                if g["tur"]=="fill": q["a"]=[x.strip() for x in q["a"].split(" / ")]
                if g["tur"]=="match": q["a"]="ABCDEFGHIJKLMNOP".index(q["a"]); assert q["a"]<len(g["sec"]),q["_yer"]
                if g["tur"]=="dizi":
                    kabul=[x.strip() for x in q["a"].split(" / ")]; tam=kabul[0]; p=q.pop("_p"); assert re.sub(r"\s+"," "," ".join(p)).lower()==re.sub(r"[.?!]$","",tam).lower() or re.sub(r" ,",",",re.sub(r"\s+"," "," ".join(p))).lower()==re.sub(r"[.?!]$","",tam).lower(),(q["_yer"],p,tam)
                    o=p+q.pop("_f",[]); once=o[:]
                    sabit=q.pop("_s",None); assert not sabit or sorted(sabit)==sorted(o),(q["_yer"],"o! satırı parçalarla uyuşmuyor")
                    if sabit: o=sabit
                    while o==once: zar.shuffle(o)
                    q["o"]=o; q["a"]=kabul
                for k in [k for k in q if k.startswith("_") and k!="_yer"]: del q[k]
    return d
def denetle(d,n,dersler,beceri):
    hepsi=[(b,g,q) for b in d["bolum"] for g in b["g"] for q in g["s"]]; assert len(hepsi)==n,(d["id"],len(hepsi)); uzun=0; mc=[0]*5; ner=0
    for b,g,q in hepsi:
        yer=q.pop("_yer",(d["id"],g.get("ad"),q.get("on"))); t=g["tur"]; assert q.get("e") and q.get("n"),(yer,"açıklama eksik")
        metin=" ".join(x for _,x in b.get("p",[]))+" "+" ".join(x for _,x in b.get("ses",[]))+" "+" ".join(x for _,x in g.get("ses",[]))+" "+" ".join(x for _,x in q.get("ses",[]))
        for x in q.get("k",[]): assert x in metin,(yer,"kanıt metinde yok",x)
        assert not q.get("d") or q["d"] in dersler,(yer,q.get("d")); assert not q.get("t") or q["t"] in beceri,(yer,q.get("t"))
        if t in("tfng","ynng"): assert q["a"] in ({"T","F","NG"} if t=="tfng" else {"Y","N","NG"}),yer; assert q.get("t") and (q.get("k") or q["a"]=="NG"),(yer,"kanıt ya da beceri yok")
        if t=="mcq":
            assert len(q["o"])==(3 if d["tur"]=="listening" else 4),(yer,len(q["o"])); assert len({re.sub(r"\W+"," ",o).lower() for o in q["o"]})==len(q["o"]),(yer,"aynı seçenek"); mc[q["a"]]+=1; ner+=len(q.get("x",{}))
            uzun+=len(q["o"][q["a"]])>1.1*max(len(o) for i,o in enumerate(q["o"]) if i!=q["a"])
        if t=="fill":
            assert "____" in q["q"],yer; assert any(re.search(r"(?<!\w)"+re.escape(a.lower())+r"(?!\w)",metin.lower()) for a in q["a"]),(yer,"yanıt metinde geçmiyor",q["a"])
            m=re.search(r"ONE WORD|TWO WORDS|THREE WORDS",g["y"]); sinir={"ONE WORD":1,"TWO WORDS":2,"THREE WORDS":3}[m[0]] if m else 9; assert len([w for w in SOZ(q["a"][0]) if not w[0].isdigit()])<=sinir,(yer,"yanıt sözcük sınırını aşıyor")
        if d["sinav"]=="IELTS" and t!="tfng" and t!="ynng": assert q.get("k"),(yer,"kanıt yok")
    kel=[len(SOZ(" ".join(x for _,x in b["p"]))) for b in d["bolum"] if b.get("p")]
    if d["sinav"]=="IELTS" and d["tur"]=="reading": assert 2150<=sum(kel)<=2750,("IELTS Reading 2150-2750 sözcük olmalı",kel,sum(kel))
    if sum(mc)>=8: assert uzun<=sum(mc)*.25,(d["id"],"doğru seçenek çok sık en uzun",uzun,sum(mc))
    return {"soru":n,"anahtar":mc,"en uzun doğru":uzun,"gerekçe":ner,"sözcük":kel,"türler":dict(collections.Counter(g["tur"] for _,g,_ in hepsi))}
SAYI={("IELTS","reading"):40,("IELTS","listening"):40,("TOEFL","t-reading"):50,("TOEFL","t-listening"):47,("TOEFL","t-writing"):10}
if __name__=="__main__":   # python3 bolumlu.py ielts-r2.txt  → doğru seçeneği belirgin biçimde en uzun olan sorular ve cevap anahtarı
    import sys
    for f in sys.argv[1:]:
        d=oku(f)
        for b in d["bolum"]:
            for g in b["g"]:
                if g["tur"]!="mcq": continue
                for q in g["s"]:
                    en=max(len(o) for i,o in enumerate(q["o"]) if i!=q["a"])
                    if len(q["o"][q["a"]])>1.1*en: print(q["_yer"],len(q["o"][q["a"]]),en,"|",q["o"][q["a"]],"|",max((o for i,o in enumerate(q["o"]) if i!=q["a"]),key=len))
        print(d["id"],"".join("ABCDE"[q["a"]] for b in d["bolum"] for g in b["g"] if g["tur"]=="mcq" for q in g["s"]))
