"""Doğru cevabın harfini değiştirir: python3 dengele.py dosya.txt 12:A 33:A  (soru no : yeni harf)
Doğru seçenek hedefteki seçenekle yer değiştirir; X satırlarındaki harfler de düzelir. Harf verilmezse yalnız anahtarı yazar."""
import sys
f=sys.argv[1]; is_=dict((int(a),b) for a,b in (x.split(":") for x in sys.argv[2:])); L=open(f,encoding="utf-8").read().split("\n"); no=0; anahtar=[]; i=0
while i<len(L):
    if L[i].startswith("Q "):
        no+=1; j=i+1; op=[]; xs=[]
        while j<len(L) and not L[j].startswith(("Q ","#")):
            if L[j].startswith(("- ","* ")): op.append(j)
            if L[j].startswith("X "): xs.append(j)
            j+=1
        a=next(k for k,s in enumerate(op) if L[s][0]=="*")
        if no in is_:
            b="ABCDE".index(is_[no]); L[op[a]],L[op[b]]=L[op[b]],L[op[a]]; h={"ABCDE"[a]:"ABCDE"[b],"ABCDE"[b]:"ABCDE"[a]}
            for s in xs: L[s]="X "+h.get(L[s][2],L[s][2])+L[s][3:]
            a=b
        anahtar.append("ABCDE"[a]); i=j; continue
    i+=1
if is_: open(f,"w",encoding="utf-8").write("\n".join(L))
print("\n".join(" ".join(f"{n+1}{anahtar[n]}" for n in range(s,min(s+20,len(anahtar)))) for s in range(0,len(anahtar),20))); print({h:anahtar.count(h) for h in "ABCDE"})
