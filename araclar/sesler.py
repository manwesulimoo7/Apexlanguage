"""Ses laboratuvarı: Türkçe konuşanların karıştırdığı sesler, en küçük çiftler (ship / sheep) ve nasıl söylendikleri.
kaynak/sesler.json üretir; her çiftin gerçekten tek sesle ayrıldığını sözlükteki okunuşlarla denetler."""
import json,os,re,sys
K=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","kaynak")
# [kimlik, ad, IPA a, IPA b, ipucu, çiftler]; ipucu: (a sesi nasıl çıkar, b sesi nasıl çıkar, kulağa ne dikkat etmeli)
SES=[
("i","ship ve sheep","ɪ","iː",("Kısa ve gevşek. Türkçedeki ı ile i'nin arasında, dudaklar serbest.","Uzun ve gergin. Dudaklar gülümser gibi yana açılır.","Önce süreye değil sesin rengine kulak ver: sheep'teki ses daha ince ve parlaktır."),
 "ship sheep, live leave, bit beat, sit seat, fit feet, hit heat, rich reach, will wheel, fill feel, slip sleep, chip cheap, list least, itch each, pick peak, sin scene, lip leap, hill heel, bin bean, still steel, grin green, knit neat, dip deep"),
("e","man ve men","æ","ɛ",("Çeneni iyice indir, ağzın a der gibi açıkken e de. Türkçede bu ses yok.","Bildiğimiz e. Çene daha kapalı.","bad derken ağız bed'dekinden belirgin biçimde daha açıktır ve ses biraz uzar."),
 "man men, bad bed, sad said, pan pen, sat set, land lend, had head, bag beg, gas guess, band bend, sand send, dad dead, tan ten, mass mess, bat bet, pat pet, tack tech, vat vet, lag leg"),
("a","cup ve cap","ʌ","æ",("Kısa ve gevşek bir a. Çene az açılır, ses ağzın ortasında kalır.","Çene iyice iner, dil öne gelir: a ile e arası geniş bir ses.","cup kısa ve koyu, cap açık ve parlaktır."),
 "cup cap, cut cat, hut hat, but bat, run ran, fun fan, drunk drank, sung sang, truck track, much match, bug bag, mud mad, bun ban, stuff staff, uncle ankle, hung hang, crush crash, butter batter"),
("th_t","three ve tree","θ","t",("Dilinin ucunu üst ön dişlerinin altından hafifçe çıkar ve üfle. Ses değil, hava çıkar.","Dil üst dişlerin arkasına vurur, kısa bir patlama olur.","th uzayabilir (thhh), t uzayamaz."),
 "three tree, thin tin, thick tick, thank tank, both boat, math mat, tenth tent, thought taught, through true, theme team, faith fate, fourth fort, thigh tie, death debt"),
("th_s","think ve sink","θ","s",("Dilin ucu dişlerin arasında, hava yumuşak ve yayvan çıkar.","Dil dişlerin arkasında kalır, hava ıslık gibi keskin çıkar.","s tiz bir ıslıktır, th ise daha boğuk bir üfleme."),
 "think sink, thick sick, mouth mouse, path pass, worth worse, thing sing, thumb sum, faith face, math mass, youth use, tenth tense, forth force, moth moss, thank sank, theme seem, thigh sigh"),
("dh","they ve day","ð","d",("think'teki th ile aynı yer, ama bu kez ses tellerini titret.","Dil üst dişlerin arkasına vurur.","d kısa bir vuruştur, th titreşerek akar."),
 "they day, then den, there dare, those doze, breathe breed, though dough, lather ladder, worthy wordy, other udder"),
("w","wine ve vine","w","v",("Dudaklarını ıslık çalacakmış gibi yuvarla. Dişlerin dudağına değmesin.","Üst dişlerin alt dudağına değer ve ses titrer.","Türkçedeki v ikisinin arasında kalır; bu yüzden ikisini de abartarak söyle."),
 "wine vine, west vest, wet vet, while vile, wheel veal, worse verse, wary vary, wiper viper, whale veil, wow vow, went vent, wane vein"),
("ng","sing ve sin","ŋ","n",("Dilinin arkası damağa değer, ses burnundan çıkar. Sonda g'yi patlatma.","Dilin ucu üst dişlerin arkasına değer.","sing 'sin-g' değildir: sonda ayrı bir g duyulmaz."),
 "sing sin, thing thin, wing win, king kin, ping pin, bang ban, rang ran, sung sun, tongue ton, gong gone, fang fan, rung run"),
("son","bag ve back","voiced","voiceless",("Sondaki sesi sertleştirme ve önündeki ünlüyü uzat.","Sondaki ses serttir, önündeki ünlü kısa kesilir.","Farkı çoğu zaman son harften değil, ünlünün uzunluğundan duyarsın."),
 "bag back, bad bat, feed feet, dog dock, lab lap, rise rice, eyes ice, prize price, save safe, leave leaf, need neat, ride right, side site, cab cap, rib rip, bed bet, pig pick, card cart, hard heart, send sent, build built, lose loose, peas peace"),
("o","low ve law","oʊ","ɔ",("o ile başlar, u ile biter; dudaklar kapanır.","Ağız açık kalır, ses baştan sona aynıdır.","low kayar, law sabit durur."),
 "low law, coat caught, boat bought, hole hall, bowl ball, so saw, woke walk, cold called, pose pause, choke chalk, row raw, flow flaw, sew saw, tow tall"),
("u","full ve fool","ʊ","uː",("Kısa ve gevşek. Dudaklar az yuvarlanır.","Uzun ve gergin. Dudaklar iyice öne uzar.","ship ile sheep arasındaki farkın u'lu karşılığıdır."),
 "full fool, pull pool, soot suit, would wooed, could cooed, should shooed, hood who'd"),
]
# yazılışı farklı, söylenişi aynı: tarayıcı bunları yazarsa da doğru sayılır
ES="beat:beet heel:heal,he'll steel:steal feet:feat scene:seen peak:peek,peke knit:nit bin:been leave:lieve but:butt fourth:forth through:threw sum:some sink:sync there:their,they're dough:doe day:dey wine:whine wheel:we'll whale:wail,wales wane:wayne vein:vain,vane sun:son ton:tun right:write,rite peas:pees,p's peace:piece site:sight,cite need:knead,kneed neat:neet prize:prise,pries dock:doc,dok sent:cent,scent heart:hart build:billed hole:whole hall:haul ball:bawl bowl:boll so:sew,sow sew:so,sow pause:paws row:roe,rho flow:floe tow:toe would:wood tie:thai,thigh? caught:cot bought:bot theme:them? seem:seam use:youth? tense:tents eyes:i's,ayes rise:rye's cap:capp ran:ran bat:bat band:banned find:fined two:to three:3 tree:tree ten:10 tenth:10th fourth:4th,forth team:teem read:red feel:feal will:wil lap:lapp card:kard cart:kart lab:lab ice:ice rice:rice law:la low:lo raw:rah".split()
ES={x.split(":")[0]:[y for y in x.split(":")[1].split(",") if "?" not in y and y!=x.split(":")[0]] for x in ES}
def oku(w):
    w0=w.lower(); f=f"{K}/sozluk/{re.sub('[^a-z]','',w0)[:2]}.json"
    d=json.load(open(f,encoding="utf-8")); return d.get(w) or d.get(w0)
oz={l.split("\t")[0]:l.split("\t") for l in open(K+"/sozluk/ozet.tsv",encoding="utf-8").read().split("\n")}
ANLAM={"feet":"ayaklar","men":"adamlar","sat":"oturdu","said":"dedi","ran":"koştu","drank":"içti","drunk":"içilmiş, sarhoş","sung":"söylenmiş","sang":"söyledi","taught":"öğretti","thought":"düşünce","sank":"battı","bought":"satın aldı","caught":"yakaladı","woke":"uyandı","called":"aradı","went":"gitti","rang":"çaldı","rung":"çalınmış","sent":"gönderdi","built":"inşa etti","would":"-erdi","could":"-ebilirdi","should":"-meli","wooed":"kur yaptı","cooed":"mırıldandı","shooed":"kışkışladı","hung":"asıldı","laughed":"güldü","had":"sahipti","left":"sol, ayrıldı","peas":"bezelyeler","eyes":"gözler","Dan":"Dan (ad)","Luke":"Luke (ad)","Han":"Han (ad)","Ron":"Ron (ad)","who'd":"kim -erdi","tow":"çekmek (araç)","lather":"köpük","udder":"meme (hayvan)","wordy":"laf kalabalığı","moss":"yosun","moth":"güve","tense":"gergin","forth":"ileri","vat":"fıçı, tekne","den":"in, mağara","doze":"uyuklamak","vile":"iğrenç","veal":"dana eti","wane":"azalmak","vein":"damar","viper":"engerek","kin":"akraba","ping":"tık sesi","gong":"gong","fang":"zehirli diş","dock":"rıhtım","fort":"kale","debt":"borç","tech":"teknoloji","tack":"raptiye","soot":"is, kurum","suit":"takım elbise","use":"kullanım","row":"sıra","raw":"çiğ","sew":"dikmek","batter":"sulu hamur","bin":"çöp kutusu","knit":"örmek","sin":"günah","scene":"sahne","heel":"topuk","hood":"kapüşon","staff":"personel","mad":"deli","ban":"yasak","bun":"yuvarlak çörek","lag":"gecikme","live":"yaşamak","leave":"ayrılmak","will":"-ecek","but":"ama","the":"","so":"bu yüzden","saw":"gördü","there":"orada","dare":"cesaret etmek","than":"-den (karşılaştırma)","then":"sonra","those":"şunlar","they":"onlar","though":"yine de","dough":"hamur","other":"diğer","while":"-iken","both":"ikisi de","through":"içinden","worthy":"değer, layık","pat":"hafifçe vurmak","mat":"paspas","tick":"tik işareti","tin":"teneke","tank":"tank, depo","fate":"kader","tie":"kravat, bağlamak","thigh":"uyluk","sigh":"iç çekmek","theme":"tema","faith":"inanç","path":"patika","pass":"geçmek","mass":"kütle","mess":"dağınıklık","worth":"değer","worse":"daha kötü","youth":"gençlik","thumb":"başparmak","sum":"toplam","pose":"poz vermek","pause":"duraklama","choke":"boğulmak","chalk":"tebeşir","flow":"akış","flaw":"kusur","low":"alçak","law":"yasa","hall":"salon","hole":"delik","bowl":"kâse","ball":"top","tall":"uzun boylu","side":"yan, taraf","site":"alan, yer","ride":"binmek","right":"sağ, doğru","rise":"yükselmek","rice":"pirinç","prize":"ödül","price":"fiyat","save":"kurtarmak","safe":"güvenli","leaf":"yaprak","need":"ihtiyaç duymak","neat":"düzenli","lose":"kaybetmek","loose":"gevşek","peace":"barış","card":"kart","cart":"el arabası","hard":"sert, zor","heart":"kalp","cab":"taksi","cap":"şapka, kep","rib":"kaburga","rip":"yırtmak","lab":"laboratuvar","lap":"kucak, tur","feed":"beslemek","back":"arka, sırt","bag":"çanta","vet":"veteriner","wet":"ıslak","west":"batı","vest":"yelek","wine":"şarap","vine":"asma","verse":"dize, mısra","wary":"ihtiyatlı","vary":"değişmek","wiper":"silecek","whale":"balina","veil":"peçe, örtü","wow":"vay","vow":"yemin","vent":"havalandırma","wheel":"tekerlek","ton":"ton (ağırlık)","tongue":"dil","breathe":"nefes almak","breed":"üretmek, cins","ladder":"merdiven","day":"gün","stuff":"eşya, şey","ankle":"ayak bileği","uncle":"amca, dayı","crush":"ezmek","crash":"kaza, çarpma","track":"iz, pist","truck":"kamyon","foot":"ayak","food":"yiyecek","gone":"gitmiş","ship":"gemi","fit":"uymak, formda","chip":"cips, çip","least":"en az","seat":"koltuk, oturma yeri","bit":"parça","reach":"ulaşmak","pick":"seçmek","bean":"fasulye","green":"yeşil","grin":"sırıtış","still":"hâlâ, hareketsiz","sing":"şarkı söylemek","thing":"şey","bug":"böcek","king":"kral","dog":"köpek","pig":"domuz","mouse":"fare","fool":"aptal","match":"maç, kibrit","true":"doğru","death":"ölüm","cat":"kedi","bed":"yatak","mud":"çamur","tent":"çadır","tenth":"onuncu","team":"takım","boat":"tekne","slip":"kaymak","itch":"kaşıntı","each":"her biri","cheap":"ucuz","sad":"üzgün","fan":"hayran","thin":"ince","win":"kazanmak","sun":"güneş","bang":"patlama sesi","butter":"tereyağı","sick":"hasta","force":"güç","face":"yüz","math":"matematik","bath":"banyo","ice":"buz","hit":"vurmak","rich":"zengin","dad":"baba","dead":"ölü","ten":"on","tan":"bronz ten","send":"göndermek","build":"inşa etmek","cold":"soğuk","coat":"palto","full":"dolu","look":"bakmak","pin":"toplu iğne","cup":"fincan","hat":"şapka","dip":"batırmak","gas":"gaz","guess":"tahmin etmek","lend":"ödünç vermek","set":"ayarlamak","bed":"yatak","bad":"kötü"}
def kisa(w):
    if w in ANLAM: return ANLAM[w]
    o=oz.get(w) or oz.get(w.lower())
    if not o or o[1].startswith(">"): print("ANLAM YOK",w); return ""
    return ", ".join([x.strip() for x in o[1].split(",") if not x.strip().startswith("(")][:2])
duz=lambda s: s.replace("ː","").replace("ɚ","ər").replace("ɝ","ər").replace("(","").replace(")","").replace("ˈ","").replace("ˌ","").replace("ɹ","r").replace("ɫ","l").replace("ɡ","g").replace("ɐ","ʌ").replace(".","").replace("ʰ","").replace("t͡ʃ","tʃ").replace("d͡ʒ","dʒ")
out=[]; uy=[]
for id,ad,a,b,ip,cift in SES:
    L=[]
    for c in cift.split(", "):
        x,y=c.split(" "); L.append([x,kisa(x),y,kisa(y)]); p,q=oku(x),oku(y)
        if p and q and p.get("i") and q.get("i"):
            P,Q=duz(p["i"]),duz(q["i"])
            # aynı uzunlukta tek farklı ses mi?
            f=[(m,n) for m,n in zip(P,Q) if m!=n]
            if not (abs(len(P)-len(Q))<=1 and len(f)<=2): uy.append((id,x,p["i"],y,q["i"]))
        elif x[0].islower() and y[0].islower(): uy.append((id,x,p and p.get("i"),y,q and q.get("i")))
    out.append({"id":id,"ad":ad,"a":a if a!="voiced" else "b d g z v","b":b if b!="voiceless" else "p t k s f","ip":list(ip),"c":L})
lv={w:l[2] for w,l in oz.items() if len(l)>2}
NADIR={"wooed","cooed","shooed","rung","sung","rang","ton","kin","youth","sank"}
for x in out:
    x["ka"],x["kb"]=("d","t") if x["id"]=="son" else (x["a"],x["b"])
    for c in x["c"]: c.append(1 if all(w not in NADIR and w[0].islower() and "'" not in w and lv.get(w,"3" if w in ANLAM else "9") in "1234" for w in (c[0],c[2])) else 0)   # 1: ikisi de sık kelime, tarayıcı ayırt edebilir
json.dump({"s":out,"es":{k:v for k,v in ES.items() if v and any(k in (c[0],c[2]) for x in out for c in x["c"])}},open(K+"/sesler.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
print(len(out),"ses farkı",sum(len(x["c"]) for x in out),"çift"); [print("BAK",u) for u in uy]
