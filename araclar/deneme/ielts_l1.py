import json
G=lambda tur,y,yt,s,sec=None:{k:v for k,v in dict(tur=tur,y=y,yt=yt,sec=sec,s=s).items() if v is not None}
f=lambda q,a,e:{"q":q,"a":a if isinstance(a,list) else [a],"e":e}
t=lambda q,a,e:{"q":q,"a":a,"e":e}
m=lambda q,o,a,e:{"q":q,"o":o,"a":a,"e":e}
def konus(txt):
    o=[]
    for l in txt.strip().split("\n"):
        sp,x=l.split(": ",1); o.append([sp.strip(),x.strip()])
    return o
S1=konus("""R: Good morning, Riverside Bike Hire. Tom speaking. How can I help you?
C: Oh, hello. I'd like to hire some bicycles for next weekend, if you still have any.
R: Let me check. Is that for Saturday or Sunday?
C: Saturday the fourteenth. Just for the day.
R: That's fine. Can I take your name, please?
C: Yes, it's Helen Marsh. That's M, A, R, S, H.
R: Thank you. And a phone number, in case there's a problem?
C: It's oh seven seven one, four five nine, two two eight six.
R: Two two eight six. Great. How many of you are there?
C: There are four of us. Two adults and two children.
R: And how old are the children? We need to give them bikes of the right size.
C: My son's eleven, and my daughter's seven.
R: Right. Your son can probably take a small adult bike, but your daughter will need a children's one. Have you hired from us before?
C: No, it's our first time. How much does it cost?
R: Adult bikes are eighteen pounds a day, and children's bikes are twelve. That includes a helmet and a lock.
C: So helmets are free. Good. My husband has a bad back, actually. Do you have anything that would be easier for him?
R: We do have electric bikes. They're twenty-eight pounds a day instead of eighteen, but they make the hills much easier.
C: Yes, I think he'd like that. Let's take one of those for him.
R: No problem. Now, where are you planning to go?
C: We thought we'd ride along the canal to the old windmill.
R: Ah, I'm afraid part of the canal path is closed this month. They're repairing a bridge. I'd recommend the forest route instead. It's about sixteen kilometres there and back, and it's nearly all flat.
C: That sounds perfect. Is there anywhere to eat on the way?
R: There's a farm that sells home-made soup and sandwiches, about halfway. It's called Hill Farm. But they only take cash, so make sure you bring some.
C: That's useful to know. What time do you open?
R: We open at half past eight on Saturdays, but if you want an electric bike, please come at nine, because we need to show you how it works.
C: Nine o'clock, then. And when do we have to bring them back?
R: By six in the evening. If you're late, there's an extra charge of five pounds for each half hour.
C: We'll be back long before that. Do I pay now?
R: You only pay a deposit now. It's twenty pounds, and you'll get it back when you return the bikes. You'll also need to bring some identification on the day, a passport or a driving licence.
C: My driving licence will do, then. Thank you very much.""")
S2=konus("""G: Good afternoon, everybody, and welcome to Ashcombe House. My name's Peter, and before you explore on your own I'd like to tell you a little about the house and how to find your way around.
G: The house was built in 1782 for a family who had made their fortune in the wool trade. They lost most of it a hundred years later, and during the First World War the building was used as a hospital. After that it stood empty for almost thirty years. It was bought by the town in 1951, and most people expected it to become a hotel. Instead, thanks to a campaign by a local teacher, it opened as a museum, and that is what it has been ever since.
G: The museum has changed a great deal in the last two years. We used to keep our objects in glass cases with long labels, and to be honest visitors found it rather dull. Now you can pick up many of the things you see, and actors in costume will be happy to answer your questions. The one room where I must ask you not to touch anything is the library, because the books are extremely delicate.
G: If you have children with you, do visit the kitchen. There's a bread-making activity every hour, and it's by far the most popular thing we do. You don't need to book, but please note that it isn't suitable for children under five, since the ovens are real and very hot.
G: Now, let me explain where everything is. We're standing in the entrance hall. If you go through the door on my left, you'll come to the shop, and just behind the shop there's the café. The stairs in front of me lead to the first floor, where you'll find the bedrooms at the front of the house and the costume collection at the back. If you turn right from here, you'll reach the kitchen, and from the kitchen a door takes you out to the walled garden. The old stables are at the far end of the garden, and that's where today's special exhibition is, about the history of toys. Finally, the toilets are downstairs, next to the cloakroom, where you can leave your coats and bags.
G: One last thing. The house closes at five, but the garden stays open until sunset, so you're welcome to enjoy it for as long as you like. I hope you have a wonderful afternoon.""")
S3=konus("""T: Come in, Maya, Daniel. So, how is the project on food waste coming along?
M: Quite well, I think. We've finished collecting the data from the university canteen.
D: Yes, we weighed what people left on their plates every lunchtime for two weeks.
T: And did anything surprise you?
M: I expected people to waste vegetables more than anything else. But in fact it was bread. Nearly a third of it was thrown away.
D: I wasn't so surprised by that, because it's free. People take two pieces without thinking about it.
T: That's an interesting point. What about the size of the plates? I remember you wanted to test that.
D: We did. In the second week the canteen used smaller plates, and waste fell by nearly a quarter.
M: Although we should be careful. The second week was also just before the exams, and there were fewer students around.
T: Exactly, Maya. You need to mention that in your report. How did you allow for it?
M: We divided the waste by the number of meals sold, so it's an average for each person.
T: Good. That's the right way to do it. Now, you were also going to interview some students.
D: We'd planned thirty interviews, but we only managed nineteen. People were always in a hurry.
T: Nineteen is enough for a project of this size, as long as you don't claim too much. What did they tell you?
M: Most of them said they felt guilty about wasting food. But when we asked why it happened, they blamed the portions, not themselves.
D: One girl said something clever, I thought. She said that you can always ask for more, but you can't ask for less. I'd like to use that as our title.
M: I'm not sure about that. I think a title should tell the reader what the study is about.
T: You could do both. Use the quotation, and then add a clear subtitle.
D: Oh, that's a good solution.
T: Now, let's talk about what still has to be done. Who's writing which part?
M: I'll write the introduction, because I've done most of the reading.
D: And I'm doing the graphs, since I've got the software for it.
T: What about the section on method?
M: We've already written that together.
T: Fine. And the conclusion?
D: Could we do that after we've talked to you again? We'd like your opinion on the results first.
T: Of course. Send me the graphs by Thursday, and we'll meet on Monday. One more thing. The canteen manager has asked to see your results. I suggest you prepare a single page for her, in plain language. She won't have time to read the whole report.
M: I can do that. My summer job was writing leaflets, so I'm used to it.
T: Excellent. Then I'll see you both on Monday.""")
S4=konus("""L: Good morning. In today's lecture I want to look at something that most of us have never thought about: how people kept things cold before the refrigerator was invented.
L: The simplest method, of course, was to use ice that nature provided. In ancient Persia, more than two thousand years ago, engineers built tall, cone-shaped buildings in the desert called yakhchals. The word means ice pit. The walls were up to two metres thick at the base and were made of a special mixture of sand, clay, egg whites, goat hair and ash, which kept out both heat and water. In winter, water was led into shallow pools beside the building and froze overnight. The ice was then cut and stored inside, and it lasted right through the summer.
L: In other places, ice became a business. The best-known example is Frederic Tudor of Boston. In 1806, at the age of twenty-two, he bought a ship, filled it with ice from a frozen lake and sent it to the Caribbean. His neighbours thought he was mad, and at first it looked as though they were right, because most of the ice melted and he lost a great deal of money. But Tudor kept experimenting. He discovered that sawdust, which the timber industry was glad to give away, was an excellent way to keep the ice from melting. By the 1830s he was sending ice as far as India, a voyage of four months, and more than half of it arrived safely.
L: The effects of this trade were enormous. For the first time, fresh meat and fish could be transported over long distances. Doctors used ice to bring down fevers. And people in hot countries developed a taste for cold drinks which they've never lost.
L: What finally ended the trade was not a single invention but a problem with quality. As cities grew, the lakes and rivers from which the ice was taken became polluted, and in the 1890s several outbreaks of disease were traced to dirty ice. By then machines that could produce ice had been available for some time, but they were large, noisy and expensive. Fear of illness gave people a reason to pay for them.
L: The household refrigerator came later still. The first models, in the 1910s, cost more than a car. They also used gases that were poisonous if they leaked, and there were several fatal accidents. In 1928 chemists developed a new gas which was neither poisonous nor likely to catch fire, and by the middle of the century a refrigerator could be found in most American kitchens. Unfortunately, we now know that this gas damages the ozone layer, which protects us from the sun's radiation, and it was banned by international agreement in the 1980s.
L: So, what can we learn from this history? I'd suggest two things. The first is that people don't adopt a new technology simply because it is better; they often wait until the old one frightens them. The second is that old ideas may be worth a second look. In several hot countries, architects are now studying the yakhchal in order to design buildings that stay cool without using any electricity at all.""")
d={"id":"ielts-l1","sinav":"IELTS","tur":"listening","ad":"IELTS Listening 1","sure":2400,"bolum":[
 {"ad":"Part 1","baslik":"Hiring bicycles","ses":S1,"kim":{"R":"m1","C":"f1"},"g":[G("fill","Complete the booking form. Write ONE WORD AND/OR A NUMBER for each answer.","Formu doldurun. Her yanıt bir sözcük ve/veya bir sayı.",[
   f("Customer's name: Helen ____",["Marsh"],"Harf harf söylüyor: M, A, R, S, H."),
   f("Phone number: 0771 459 ____",["2286"],"\"two two eight six\"."),
   f("Age of daughter: ____",["7","seven"],"Oğlu on bir, kızı yedi yaşında."),
   f("Price of an electric bike: £ ____ a day",["28","twenty-eight","twenty eight"],"\"twenty-eight pounds a day instead of eighteen\"."),
   f("The canal path is closed because a ____ is being repaired.",["bridge"],"\"They're repairing a bridge.\""),
   f("Recommended route: the ____",["forest","forest route"],"\"I'd recommend the forest route instead.\""),
   f("Length of the route: ____ km",["16","sixteen"],"\"about sixteen kilometres there and back\"."),
   f("Hill Farm accepts only ____.",["cash"],"\"they only take cash\"."),
   f("Time to arrive: ____",["9","9:00","nine","9.00","9 o'clock","nine o'clock","9 am","9am"],"Elektrikli bisiklet için dokuzda gelmeleri isteniyor; açılış sekiz buçukta."),
   f("Identification to bring: driving ____",["licence","license"],"\"My driving licence will do\".")])]},
 {"ad":"Part 2","baslik":"Ashcombe House","ses":S2,"kim":{"G":"m2"},"g":[
  G("mcq","Choose the correct letter, A, B or C.","Doğru seçeneği bulun.",[
   m("During the First World War, Ashcombe House was used as",["a school.","a hospital.","a hotel."],1,"\"the building was used as a hospital\"."),
   m("The house became a museum because of",["a local teacher.","the wool trade.","the original family."],0,"\"thanks to a campaign by a local teacher\"."),
   m("What is new about the museum?",["The labels are longer.","Visitors may touch many of the objects.","There are more glass cases."],1,"\"Now you can pick up many of the things you see\"."),
   m("In which room must visitors not touch anything?",["the kitchen","the bedrooms","the library"],2,"\"the library, because the books are extremely delicate\"."),
   m("The bread-making activity is not suitable for",["children under five.","large groups.","visitors who have not booked."],0,"Fırınlar gerçek ve çok sıcak: beş yaş altına uygun değil.")]),
  G("match","Where can visitors find the following? Choose the correct place, A–G.","Ziyaretçiler bunları nerede bulur? A–G arasından seçin.",[
   t("the café",0,"\"just behind the shop there's the café\"."),
   t("the costume collection",3,"Birinci katta, evin arka tarafında."),
   t("the toy exhibition",5,"\"at the far end of the garden\": eski ahırlarda."),
   t("the way to the walled garden",4,"\"from the kitchen a door takes you out to the walled garden\"."),
   t("the toilets",6,"\"downstairs, next to the cloakroom\".")],
   ["A  behind the shop","B  in the entrance hall","C  on the first floor, at the front","D  on the first floor, at the back","E  through the kitchen","F  in the old stables","G  downstairs"])]},
 {"ad":"Part 3","baslik":"A project on food waste","ses":S3,"kim":{"T":"m1","M":"f1","D":"m2"},"g":[
  G("mcq","Choose the correct letter, A, B or C.","Doğru seçeneği bulun.",[
   m("What did the students find people wasted most?",["vegetables","meat","bread"],2,"\"in fact it was bread\"."),
   m("Daniel thinks this happens because the food",["does not cost anything.","does not taste good.","is served in large portions."],0,"\"because it's free\"."),
   m("Why does Maya say they should be careful about the results of the second week?",["The plates were not all the same size.","There were fewer students in the canteen.","Some of the data was lost."],1,"Sınavlardan hemen önceydi, öğrenci azdı."),
   m("How many students did they interview?",["nine","nineteen","thirty"],1,"Otuz planladılar, on dokuz yapabildiler."),
   m("What do they decide about the title of the report?",["to use only the quotation","to use a quotation and a subtitle","to ask the canteen manager"],1,"\"Use the quotation, and then add a clear subtitle.\"")]),
  G("match","Who will do each of the following tasks? Choose from the list, A–D.","Bu işleri kim yapacak? Listeden seçin.",[
   t("write the introduction",0,"Maya: \"I'll write the introduction\"."),
   t("prepare the graphs",1,"Daniel: \"I'm doing the graphs\"."),
   t("describe the method",2,"\"We've already written that together.\""),
   t("write the conclusion",3,"Öğretmenle görüştükten sonra yazılacak."),
   t("write a page for the canteen manager",0,"Maya: \"I can do that. My summer job was writing leaflets\".")],
   ["A  Maya","B  Daniel","C  already done by both","D  to be done after the next meeting"])]},
 {"ad":"Part 4","baslik":"Keeping things cold","ses":S4,"kim":{"L":"f1"},"g":[G("fill","Complete the notes. Write ONE WORD AND/OR A NUMBER for each answer.","Notları tamamlayın. Her yanıt bir sözcük ve/veya bir sayı.",[
   f("Persian ice houses had walls up to ____ metres thick.",["2","two"],"\"up to two metres thick at the base\"."),
   f("The walls were made of sand, clay, egg whites, goat ____ and ash.",["hair"],"\"goat hair and ash\"."),
   f("Water froze overnight in shallow ____.",["pools","pool"],"\"water was led into shallow pools\"."),
   f("Frederic Tudor sent his first ship to the ____ in 1806.",["Caribbean"],"\"sent it to the Caribbean\"."),
   f("He used ____ to stop the ice from melting.",["sawdust"],"\"sawdust ... was an excellent way to keep the ice from melting\"."),
   f("Doctors used ice to treat ____.",["fevers","fever"],"\"to bring down fevers\"."),
   f("In the 1890s, people became ill because the ice was ____.",["dirty","polluted"],"\"outbreaks of disease were traced to dirty ice\"."),
   f("The first household refrigerators cost more than a ____.",["car"],"\"cost more than a car\"."),
   f("The gas developed in 1928 was later found to damage the ____ layer.",["ozone"],"\"this gas damages the ozone layer\"."),
   f("Architects now study old ice houses in order to design buildings that need no ____.",["electricity"],"\"stay cool without using any electricity at all\".")])]}]}
n=sum(len(g["s"]) for b in d["bolum"] for g in b["g"]); assert n==40,n
for b in d["bolum"]:
    assert set(x[0] for x in b["ses"])==set(b["kim"]),b["ad"]
    for g in b["g"]:
        for s in g["s"]:
            if g["tur"]=="match": assert 0<=s["a"]<len(g["sec"])
            if g["tur"]=="mcq": assert len(s["o"])==3
print([sum(len(x[1].split()) for x in b["ses"]) for b in d["bolum"]],n); json.dump(d,open("ielts-l1.json","w",encoding="utf-8"),ensure_ascii=False,indent=0)
