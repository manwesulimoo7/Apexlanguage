"""Seçenek sırasını düzenler.
  python3 dengele.py dosya.txt              anahtarı yazar
  python3 dengele.py dosya.txt 12:A 33:A    12. ve 33. sorunun doğru seçeneğini A'ya alır
  python3 dengele.py dosya.txt --dagit 7    bütün soruları dengeli dağıtır (7: rastgelelik tohumu)
X satırlarındaki harfler de düzelir. I-V numaralı (sırası sabit) sorulara dokunulmaz."""
import random,sys
f=sys.argv[1]; L=open(f,encoding="utf-8").read().split("\n"); S=[]; i=0
while i<len(L):
    if L[i].startswith("Q "):
        j=i+1; op=[]; xs=[]
        while j<len(L) and not L[j].startswith(("Q ","#")):
            if L[j].startswith(("- ","* ")): op.append(j)
            if L[j].startswith("X "): xs.append(j)
            j+=1
        S.append((op,xs)); i=j; continue
    i+=1
dogru=lambda op: next(k for k,s in enumerate(op) if L[s][0]=="*"); sabit=lambda op: L[op[0]][2:]=="I"
def diz(op,xs,sira):   # sira[yeni yer] = eski yer
    m=[L[s] for s in op]
    for y,e in enumerate(sira): L[op[y]]=m[e]
    for s in xs: L[s]="X "+"ABCDE"[sira.index("ABCDE".index(L[s][2]))]+L[s][3:]
if "--dagit" in sys.argv:
    r=random.Random(int(sys.argv[sys.argv.index("--dagit")+1])); n=len(S); sbt={k:dogru(op) for k,(op,_) in enumerate(S) if sabit(op)}
    havuz=[h for h in range(5) for _ in range(n//5)]
    for v in sbt.values(): havuz.remove(v)
    while True:
        r.shuffle(havuz); it=iter(havuz); a=[sbt[k] if k in sbt else next(it) for k in range(n)]
        if all(len(set(a[k:k+3]))>1 for k in range(n-2)): break
    for k,(op,xs) in enumerate(S):
        if k in sbt: continue
        d=dogru(op); y=[x for x in range(5) if x!=d]; r.shuffle(y); y.insert(a[k],d); diz(op,xs,y)
else:
    for x in sys.argv[2:]:
        no,h=x.split(":"); op,xs=S[int(no)-1]; d=dogru(op); y=list(range(5)); b="ABCDE".index(h); y[d],y[b]=y[b],y[d]; diz(op,xs,y)
if len(sys.argv)>2: open(f,"w",encoding="utf-8").write("\n".join(L))
A=["ABCDE"[dogru(op)] for op,_ in S]; print("\n".join(" ".join(f"{k+1}{A[k]}" for k in range(s,min(s+20,len(A)))) for s in range(0,len(A),20))); print({h:A.count(h) for h in "ABCDE"})
