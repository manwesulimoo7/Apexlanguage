"""Deneme metinlerini (*.txt) uygulamanın okuduğu JSON'a çevirir ve denetler."""
import re,json,glob,os,collections,sys
K=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","kaynak","deneme"); os.makedirs(K,exist_ok=True)
def oku(f):
    d=None; bol=None; p=None; q=None
    for no,l in enumerate(open(f,encoding="utf-8"),1):
        l=l.rstrip("\n")
        if l.startswith("@ "): a=[x.strip() for x in l[2:].split("|")]; d={"id":a[0],"sinav":a[1],"ad":a[2],"sure":int(a[3]),"puan":float(a[4]),"b":[],"m":{},"s":[]}; continue
        if l.startswith("#B "): a=[x.strip() for x in l[3:].split("|")]; d["b"].append({"ad":a[0],"en":a[1],"y":a[2]}); p=None; continue
        if l.startswith("#P "): p=l[3:].strip(); d["m"][p]=[]; continue
        if l.startswith("Q "): p=None; q={"b":len(d["b"])-1,"q":l[2:].strip(),"o":[],"a":None}; d["s"].append(q); continue
        if l.startswith("P ") and q is not None and p is None: q["p"]=l[2:].strip(); assert q["p"] in d["m"],(f,no); continue
        if l.startswith("- ") or l.startswith("* "):
            if l[0]=="*": assert q["a"] is None,(f,no,"iki doğru"); q["a"]=len(q["o"])
            q["o"].append(l[2:].strip()); continue
        if l.startswith("E "): q["e"]=l[2:].strip(); continue
        if p is not None and l.strip(): d["m"][p].append(l.strip()); continue
        if l.strip(): raise SystemExit(f"{f}:{no}: anlaşılmayan satır: {l[:60]}")
    return d
def denetle(d,n,dagilim):
    s=d["s"]; assert len(s)==n,(d["id"],len(s)); c=collections.Counter(x["b"] for x in s); assert [c[i] for i in range(len(d["b"]))]==dagilim,(d["id"],dict(c))
    for i,x in enumerate(s,1):
        assert len(x["o"])==5 and x["a"] is not None and x.get("e"),(d["id"],i,x["q"][:40]); assert len(set(x["o"]))==5,(d["id"],i,"aynı seçenek")
    h=collections.Counter(x["a"] for x in s); return {"ABCDE"[k]:h[k] for k in range(5)}
if __name__=="__main__":
    DAG={"YDS":[6,10,10,10,6,20,5,4,4,5],"YOKDIL":[6,14,10,11,12,6,6,15]}; dizin=[]   # gerçek sınavların soru dağılımı
    D=os.path.dirname(os.path.abspath(__file__))
    for f in sorted(glob.glob(D+"/yds*.txt"))+sorted(glob.glob(D+"/yokdil*.txt")):
        d=oku(f); d["en"]=d["ad"].replace("Sosyal Denemesi","Social Sciences Mock Test").replace("Denemesi","Mock Test"); print(d["id"],denetle(d,80,DAG[d["sinav"]])); json.dump(d,open(f"{K}/{d['id']}.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":")); dizin.append({"id":d["id"],"sinav":d["sinav"],"ad":d["ad"],"en":d["en"],"n":len(d["s"]),"sure":d["sure"]})
    for f in sorted(glob.glob(D+"/ielts*.json"))+[f"{D}/toefl-{x}.json" for x in ("r1","l1","w1")]:
        d=json.load(open(f,encoding="utf-8")); json.dump(d,open(f"{K}/{d['id']}.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":")); dizin.append({"id":d["id"],"sinav":d["sinav"],"ad":d["ad"],"n":sum(len(g["s"]) for p in d["bolum"] for g in p["g"]),"sure":d["sure"],"tur":d["tur"]}); print(d["id"],dizin[-1]["n"])
    json.dump({"d":dizin},open(K+"/dizin.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
