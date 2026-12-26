"""Deneme metinlerini (*.txt) uygulamanın okuduğu JSON'a çevirir ve denetler.

Metin biçimi (satır başındaki harf ne olduğunu söyler):
  @ kimlik | SINAV | Türkçe ad | süre (sn) | doğru başına puan | alan=fen | en=İngilizce ad | bicim=YÖKDİL 2026/2
  #B bölüm | section | yönerge      #P k1  (altındaki satırlar parçanın kendisi)
  Q soru      P k1 (sorunun parçası)      - yanlış seçenek      * doğru seçenek
  E Türkçe açıklama       N İngilizce açıklama       X C | çeldirici gerekçesi | reason
  K kanıt // kanıt        T beceri                   D ders kimliği
IELTS ve TOEFL denemelerinin biçimi bolumlu.py'de anlatılır.
E ve N, "bicim" yazan denemelerde zorunludur. K parçada harfi harfine geçmelidir.
"""
import re,json,glob,os,collections,sys,bolumlu
D=os.path.dirname(os.path.abspath(__file__)); KOK=os.path.join(D,"..","..","kaynak"); K=os.path.join(KOK,"deneme"); os.makedirs(K,exist_ok=True)
# bölüm yönergelerinin İngilizcesi (arayüz İngilizceyken gösterilir); yeni yönerge yazınca buraya da ekle
YE={"Verilen cümleyi uygun şekilde tamamlayan ifadeyi bulun.":"Find the option that best completes the given sentence.",
"Verilen cümlenin en yakın çevirisini bulun.":"Find the closest translation of the given sentence.",
"Parçada numaralanmış yere uygun düşen sözcüğü ya da ifadeyi bulun.":"Find the word or phrase that fits the numbered gap in the passage.",
"Cümleler sırasıyla okunduğunda parçanın anlam bütünlüğünü bozan cümleyi bulun.":"Read the sentences in order and find the one that breaks the unity of the paragraph.",
"Cümlede boş bırakılan yerlere uygun düşen sözcüğü ya da ifadeyi bulun.":"Find the words or phrases that fit the gaps in the sentence.",
"Cümlede boş bırakılan yere uygun düşen sözcüğü ya da ifadeyi bulun.":"Find the word or phrase that fits the gap in the sentence.",
"Boş bırakılan yere, parçada anlam bütünlüğünü sağlamak için getirilebilecek cümleyi bulun.":"Find the sentence that fits the gap and keeps the paragraph coherent.",
"Soruyu parçaya göre cevaplayın.":"Answer the question according to the passage.",
"Soruları parçaya göre cevaplayın.":"Answer the questions according to the passage.",
"Verilen cümleye anlamca en yakın cümleyi bulun.":"Find the sentence that is closest in meaning to the given one.",
"Karşılıklı konuşmada boş bırakılan yeri tamamlayan ifadeyi bulun.":"Find the line that completes the dialogue."}
DAG={"YDS":[6,10,10,10,6,20,5,4,4,5],"YOKDIL":[6,14,10,11,12,6,6,15]}   # gerçek sınavların soru dağılımı
BECERI={"ana-fikir","ayrinti","cikarim","tutum","kesinlik","verilmemis","gonderim","kelime-baglam","yapi","neden-sonuc","karsilastirma","amac","esanlam","sira"}
sys.dont_write_bytecode=True
def oku(f):
    d=None; p=None; q=None
    for no,l in enumerate(open(f,encoding="utf-8"),1):
        l=l.rstrip("\n"); yer=f"{os.path.basename(f)}:{no}"
        if l.startswith("@ "):
            a=[x.strip() for x in l[2:].split("|")]; d={"id":a[0],"sinav":a[1],"ad":a[2],"sure":int(a[3]),"puan":float(a[4]),"b":[],"m":{},"s":[]}
            for e in a[5:]: k,v=e.split("=",1); d[k.strip()]=v.strip()
            continue
        if l.startswith("#B "): a=[x.strip() for x in l[3:].split("|")]; d["b"].append({"ad":a[0],"en":a[1],"y":a[2],"ye":YE[a[2]]}); p=None; continue
        if l.startswith("#P "): p=l[3:].strip(); d["m"][p]=[]; continue
        if l.startswith("Q "): p=None; q={"b":len(d["b"])-1,"q":l[2:].strip(),"o":[],"a":None}; d["s"].append(q); continue
        if p is not None:
            if l.strip(): d["m"][p].append(l.strip())
            continue
        if l.startswith("P ") and q is not None: q["p"]=l[2:].strip(); assert q["p"] in d["m"],yer; continue
        if l.startswith("- ") or l.startswith("* "):
            if l[0]=="*": assert q["a"] is None,(yer,"iki doğru"); q["a"]=len(q["o"])
            q["o"].append(l[2:].strip()); continue
        if l.startswith("E "): q["e"]=l[2:].strip(); continue
        if l.startswith("N "): q["n"]=l[2:].strip(); continue
        if l.startswith("X "):
            h,tr,en=[x.strip() for x in l[2:].split("|")]; i="ABCDE".index(h); assert i<len(q["o"]) and i!=q["a"],(yer,"gerekçe doğru seçeneğe yazılmış"); q.setdefault("x",{})[str(i)]=[tr,en]; continue
        if l.startswith("K "): q["k"]=[x.strip() for x in l[2:].split("//")]; assert "p" in q and all(x in " ".join(d["m"][q["p"]]) for x in q["k"]),(yer,"kanıt parçada yok"); continue
        if l.startswith("T "): q["t"]=l[2:].strip(); assert q["t"] in BECERI,(yer,q["t"]); continue
        if l.startswith("D "): q["d"]=l[2:].strip(); continue
        if l.strip(): raise SystemExit(f"{yer}: anlaşılmayan satır: {l[:60]}")
    return d
def denetle(d,n,dagilim,dersler):
    s=d["s"]; assert len(s)==n,(d["id"],len(s)); c=collections.Counter(x["b"] for x in s); assert [c[i] for i in range(len(d["b"]))]==dagilim,(d["id"],dict(c))
    yeni="bicim" in d; son=[]
    for i,x in enumerate(s,1):
        yer=(d["id"],i,x["q"][:40]); assert len(x["o"])==5 and x["a"] is not None and x.get("e"),yer; assert len({re.sub(r"\W+"," ",o).lower() for o in x["o"]})==5,(yer,"aynı seçenek")
        assert not x.get("d") or x["d"] in dersler,(yer,x.get("d"))
        if yeni: assert x.get("n"),(yer,"İngilizce açıklama yok")
        if yeni and d["b"][x["b"]]["ad"]=="Okuduğunu anlama": assert x.get("k") and x.get("t"),(yer,"kanıt ya da beceri yok")
        son.append(x["a"]); assert not yeni or len(son)<4 or len(set(son[-4:]))>1,(yer,"aynı harf dört kez art arda")
    h=collections.Counter(x["a"] for x in s); uzun=sum(1 for x in s if x["o"][0]!="I" and len(x["o"][x["a"]])>1.1*max(len(o) for j,o in enumerate(x["o"]) if j!=x["a"]))   # belirgin biçimde uzun
    if yeni: assert max(h.values())-min(h[k] for k in range(5))<=3,(d["id"],"anahtar dengesiz",dict(h)); assert uzun<=n*.2,(d["id"],"doğru seçenek çok sık en uzun",uzun)
    return {**{"ABCDE"[k]:h[k] for k in range(5)},"en uzun doğru":uzun,"gerekçe":sum(len(x.get("x",{})) for x in s)}
def yaz(ad,d): json.dump(d,open(f"{K}/{ad}.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
if __name__=="__main__":
    dizin=[]; dersler={x["id"] for x in json.load(open(KOK+"/ders/dizin.json",encoding="utf-8"))["d"]}
    for f in sorted(glob.glob(D+"/yds*.txt"))+sorted(glob.glob(D+"/yokdil*.txt")):
        d=oku(f); d.setdefault("en",d["ad"].replace("Sosyal Denemesi","Social Sciences Mock Test").replace("Denemesi","Mock Test")); print(d["id"],denetle(d,80,DAG[d["sinav"]],dersler)); yaz(d["id"],d)
        dizin.append({"id":d["id"],"sinav":d["sinav"],"ad":d["ad"],"en":d["en"],"n":len(d["s"]),"sure":d["sure"],**({"alan":d["alan"]} if "alan" in d else {})})
    # bölümlü denemeler: ilk setler betikle (json), sonrakiler metinle (txt) yazıldı
    for s in ("ielts-r","ielts-l","toefl-r","toefl-l","toefl-w"):
        for n in range(1,20):
            t,j=f"{D}/{s}{n}.txt",f"{D}/{s}{n}.json"
            if os.path.exists(t): d=bolumlu.oku(t); say=bolumlu.denetle(d,bolumlu.SAYI[d["sinav"],d["tur"]],dersler,BECERI)
            elif os.path.exists(j): d=json.load(open(j,encoding="utf-8")); say=""
            else: continue
            yaz(d["id"],d); dizin.append({"id":d["id"],"sinav":d["sinav"],"ad":d["ad"],"n":sum(len(g["s"]) for p in d["bolum"] for g in p["g"]),"sure":d["sure"],"tur":d["tur"]}); print(d["id"],dizin[-1]["n"],say)
    yaz("dizin",{"d":dizin})
