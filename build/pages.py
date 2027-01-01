"""Writes the six pages from one set of texts, so that both languages keep one structure.
Run `python3 build/pages.py` after every change of text. With --check it writes nothing and fails when a page differs."""
import json, re, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
SITE='https://netbr3ak.github.io/Cook-book-Chronicles/'
CSP="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'"
ZP='https://commons.wikimedia.org/wiki/File:Zuppa_Tosacana.jpg'
FP='https://commons.wikimedia.org/wiki/File:Futomaki_(half_order)_(4408590378).jpg'
CC='https://creativecommons.org/licenses/by/2.0/'
words=lambda h: re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',re.sub(r'<span class="s" hidden>.*?</span>','',h))).strip()
def q(ing,num,unit,rest): return f'<b data-ing="{ing}"><span class="qty"><b>{num}</b>{" "+unit if unit else ""}</span>{rest if unit else rest.replace(' ',chr(160),1)}</b>'
def s(t,hidden=False): return f'<span class="s"{" hidden" if hidden else ""}>{t}</span>'
def noun(forms,i): return f'<span class="noun" data-forms="{forms}">{forms.split("|")[i]}</span>'
i=lambda ing,t: f'<b data-ing="{ing}">{t}</b>'

en=dict(code='en',home='index.html',other='pl',skip='Skip to the recipe',
 site='Cook Book Chronicles',
 home_title='Cook Book Chronicles: zuppa toscana and futomaki recipes',
 home_desc='A cookbook with two recipes, zuppa toscana and futomaki sushi. Say when you want to eat and it tells you when to start.',
 switch=('Polski','PL'),recipes='Recipes',eat='To eat at',want='I want to eat at',start='start at',Start='Start at',before='start before',Before='Start before',
 nav='Recipe',ing='Ingredients',steps='Steps',plan='When to start each part',free='Free',
 fewer='Fewer',more='More',metric='Metric',serve='Eat',cook='Cook step by step',guess='These times are for {}. For another number they are an estimate.',
 times=('Prep','Cook','Total'),directions='Directions',
 done='Dinner is ready',again='Cook it again',
 notes='Notes',next='Next recipe',
 photos='Photographs',fonts='Typefaces',
 colo=f'<p>Photographs: <a href="{ZP}">zuppa toscana by Joy</a> and <a href="{FP}">futomaki by Geoff Peters</a>, both <a href="{CC}">CC BY 2.0</a>. They are cropped and lightened. The roll on its own is cut out and retouched.</p>\n            <p>Set in Young Serif and Ysabeau.</p>\n            <p>Made by <a href="https://github.com/NetBr3ak">NetBr3ak</a>. <a href="https://github.com/NetBr3ak/Cook-book-Chronicles">Source code</a>, MIT licence.</p>')
pl=dict(code='pl',home='index.html',other='en',skip='Przejdź do przepisu',
 site='Cook Book Chronicles',
 home_title='Cook Book Chronicles: przepisy na zuppę toscanę i futomaki',
 home_desc='Książka kucharska z dwoma przepisami: zuppa toscana i futomaki. Powiedz, o której chcesz jeść, a podpowie, kiedy zacząć.',
 switch=('English','EN'),recipes='Przepisy',eat='Żeby zjeść o',want='Chcę jeść o',start='zacznij o',Start='Zacznij o',before='zacznij przed',Before='Zacznij przed',
 nav='Przepis',ing='Składniki',steps='Kroki',plan='Kiedy zacząć każdą część',free='Wolne',
 fewer='Mniej',more='Więcej',metric='Łyżki w ml',serve='Jesz',cook='Gotuj krok po kroku',guess='Te czasy są dla {}. Przy innej liczbie to przybliżenie.',
 times=('Przygotowanie','Gotowanie','Razem'),directions='Kroki',
 done='Kolacja gotowa',again='Gotuj jeszcze raz',
 notes='Uwagi',next='Następny przepis',
 colo=f'<p>Zdjęcia: <a href="{ZP}">zuppa toscana, Joy</a> i <a href="{FP}">futomaki, Geoff Peters</a>, oba na licencji <a href="{CC}">CC BY 2.0</a>. Są przycięte i rozjaśnione. Pojedyncza rolka jest wycięta i wyretuszowana.</p>\n            <p>Złożone krojami Young Serif i Ysabeau.</p>\n            <p>Autor: <a href="https://github.com/NetBr3ak">NetBr3ak</a>. <a href="https://github.com/NetBr3ak/Cook-book-Chronicles">Kod źródłowy</a>, licencja MIT.</p>')

def ingr(ing,qty,unit,shown,rest,noscale=False):
    n,_,u=shown.partition('~')
    return dict(ing=ing,qty=qty,unit=unit,n=n,u=u,rest=rest.replace('~','\u00a0'),ns=noscale)

zuppa=dict(id='zuppa',cls='soup',file='zuppa_toscana.html',img='soup',other='futomaki',total=75,base=6,date='2023-11-26',iso=('PT20M','PT55M','PT1H15M'),og='og-zuppa.jpg',
 lanes=[('board','board',0,20,''),('pot','pot',20,15,'sausage'),('','pot',35,10,'bacon'),('','pot',45,5,'onion'),('','pot',50,25,'potato'),('free','free open',50,25,'')],
 en=dict(name='Zuppa Toscana',go='Cook the soup',with_='Sausage, bacon, potato, spinach or kale',meta='1 hr 15 min, serves 6',
  title='Zuppa Toscana | Cook Book Chronicles',
  desc='Zuppa Toscana: a cream soup with Italian sausage, bacon, potato, and spinach or kale. Ingredients, eight short steps, ready in 1 hr 15 mins.',
  ogd='A cream soup with Italian sausage, bacon, potato, and spinach or kale. Ingredients, eight short steps, ready in 1 hr 15 mins.',
  ld='A cream soup with Italian sausage, bacon, potato, and spinach or kale.',cat='Soup',cui='Italian',yield_='6 servings',base_='6 servings',
  alt='A spoon of zuppa toscana over its bowl: kale, sausage and potato in cream broth.',
  lede='A cream soup with Italian sausage, bacon, potato, and spinach or kale. It reheats well, so cook a full pot.',
  forms='serving|servings',fm=('Fewer servings','More servings'),
  note='The amount of pepper flakes stays the same above 6 servings. You can add more to the finished soup.',
  times=('20 mins','55 mins','1 hr 15 mins'),
  ings=[ingr('sausage','1','lb','1~pound',' bulk mild Italian sausage'),ingr('flakes','1.25','tsp','1 ¼~teaspoons',' crushed red pepper flakes',True),
   ingr('bacon','4','slice','4~slices',' bacon, cut into ½-inch (1 cm) pieces'),ingr('onion','1','','1',' large onion'+s('s',True)+', diced'),
   ingr('garlic','1','tbsp','1~tablespoon',' minced garlic'),ingr('broth','5','can','5~cans',' chicken broth, 13.75 ounces (about 400 ml) each'),
   ingr('potato','6','','6',' medium potato'+s('es')+', thinly sliced'),ingr('cream','1','cup','1~cup',' heavy cream'),
   ingr('spinach','0.25','bunch','¼~bunch',' fresh spinach or kale, tough stems removed')],
  lanes=[('Board','Cut and slice everything'),('Pot','Brown the sausage'),('','Fry the bacon'),('','Onion'),('','Boil the broth and the potatoes, add the cream'),('Free','About 20 of these minutes, while the potatoes boil')],
  lanenote='The soup is on the stove for about 55 minutes. Clocks cover 50 of them. The other 5 bring the broth to a boil and wilt the leaves.',
  steps=[
   (None,0,'Heat a Dutch oven',f'Cut {q("bacon","4","slices"," of bacon")} into ½-inch (1 cm) pieces. Dice {q("onion","1",""," large onion"+s("s",True))} and slice {q("potato","6",""," medium potato"+s("es"))} thinly. Mince the garlic and strip the tough stems from the spinach or kale.'),
   (('sausage',900,'Sausage'),1,'Heat a Dutch oven',f'Heat a Dutch oven over medium-high heat. Add {q("sausage","1","pound"," of sausage")} and {q("flakes","1 ¼","teaspoons"," of pepper flakes")}. Break the meat up with a spoon for 10 to 15 minutes, as it browns.'),
   (None,1,'Heat a Dutch oven',f'Check the thickest piece of {i("sausage","sausage")} with a thermometer: 71°C (160°F) for pork, 74°C (165°F) for poultry. Lift it out onto a plate and pour away the fat.'),
   (('bacon',600,'Bacon'),2,'Turn the heat down',f'Turn the heat down to medium and fry {q("bacon","4","slices"," of bacon")} in the same pot for about 10 minutes, until crisp.'),
   (('onion',300,'Onion'),3,'Turn the heat down',f'Pour off most of the fat, keeping a few spoonfuls in the pot with the bacon. Add {q("onion","1","", " onion"+s("s",True))} and {q("garlic","1","tablespoon"," of garlic")} and cook for about 5 minutes, until the onion is soft and see-through.'),
   (None,4,'Pour in the',f'Pour in {q("broth","5","cans"," of broth")} (<span class="litres">about 2 litres</span>), turn the heat to high and bring it to a boil.'),
   (('potato',1200,'Potatoes'),4,'Pour in the',f'Add {q("potato","6",""," potato"+s("es"))} to the boiling broth and boil them gently for about 20 minutes, until a fork slides in easily.'),
   (None,4,'Pour in the',f'Turn the heat down to medium. Stir in {q("cream","1","cup"," of cream")}, the browned {i("sausage","sausage")} and {q("spinach","¼","bunch"," of spinach or kale")}. Cook for a few minutes, until the leaves wilt and the sausage is hot. Serve straight away.')],
  notes=[('Serve with','Crusty bread for the broth, and a sharp green salad to cut the cream.'),('Storing','Divide it into shallow containers and put them in the fridge within two hours. Eat it within three days, reheated to 74°C (165°F).'),('Freezing','It freezes for up to three months. Thaw it in the fridge overnight, then reheat it to 74°C (165°F).')],
  source='Adapted from “Super-Delicious Zuppa Toscana” on Allrecipes. The ingredients follow it, with kale as a second choice; the steps are written fresh.'),
 pl=dict(name='Zuppa toscana',go='Ugotuj zupę',with_='Kiełbasa, boczek, ziemniaki, szpinak lub jarmuż',meta='1 godz. 15 min, 6 porcji',
  title='Zuppa toscana | Cook Book Chronicles',
  desc='Zuppa toscana: zupa śmietankowa z włoską kiełbasą, boczkiem, ziemniakami i szpinakiem lub jarmużem. Składniki, osiem krótkich kroków, gotowa w 1 godz. 15 min.',
  ogd='Zupa śmietankowa z włoską kiełbasą, boczkiem, ziemniakami i szpinakiem lub jarmużem. Składniki, osiem krótkich kroków, gotowa w 1 godz. 15 min.',
  ld='Zupa śmietankowa z włoską kiełbasą, boczkiem, ziemniakami i szpinakiem lub jarmużem.',cat='Zupa',cui='Włoska',yield_='6 porcji',base_='6 porcji',
  alt='Łyżka zupy nad miską: jarmuż, kiełbasa i ziemniak w śmietankowym bulionie.',
  lede='Zupa śmietankowa z włoską kiełbasą, boczkiem, ziemniakami i szpinakiem lub jarmużem. Dobrze się odgrzewa, więc ugotuj pełny garnek.',
  forms='porcja|porcje|porcji',fm=('Mniej porcji','Więcej porcji'),
  note='Powyżej 6 porcji ilość płatków chili już nie rośnie. Możesz dodać więcej do gotowej zupy.',
  times=('20 min','55 min','1 godz. 15 min'),
  ings=[ingr('sausage','1','lb','450~g',' łagodnej surowej kiełbasy włoskiej, bez osłonki'),ingr('flakes','1.25','tsp','1 ¼~łyżeczki',' płatków chili',True),
   ingr('bacon','4','slice','4~plastry',' boczku, pokrojonego na kawałki po 1~cm'),ingr('onion','1','','1',' '+noun('duża cebula|duże cebule|dużych cebul|dużej cebuli',0)+', w kostkę'),
   ingr('garlic','1','tbsp','1~łyżka',' posiekanego czosnku'),ingr('broth','5','can','5~puszek',' bulionu z kurczaka, po około 400~ml'),
   ingr('potato','6','','6',' '+noun('średni ziemniak|średnie ziemniaki|średnich ziemniaków|średniego ziemniaka',2)+', w cienkich plastrach'),ingr('cream','1','cup','240~ml',' śmietanki kremówki'),
   ingr('spinach','0.25','bunch','¼~pęczka',' świeżego szpinaku lub jarmużu, bez twardych łodyg')],
  lanes=[('Deska','Pokrój wszystkie składniki'),('Garnek','Zrumień kiełbasę'),('','Usmaż boczek'),('','Cebula'),('','Zagotuj bulion i ziemniaki, dodaj śmietankę'),('Wolne','Około 20 z tych minut, gdy gotują się ziemniaki')],
  lanenote='Gotowanie zajmuje około 55 minut. Minutniki odmierzają 50, a pozostałe 5 to zagotowanie bulionu i zmiękczenie liści.',
  steps=[
   (None,0,'',f'Pokrój {q("bacon","4","plastry"," boczku")} na kawałki po 1\u00a0cm, {q("onion","1","", " "+noun("dużą cebulę|duże cebule|dużych cebul|dużej cebuli",0))} w kostkę, a {q("potato","6",""," "+noun("średni ziemniak|średnie ziemniaki|średnich ziemniaków|średniego ziemniaka",2))} w cienkie plastry. Posiekaj czosnek i odetnij twarde łodygi szpinaku lub jarmużu.'),
   (('sausage',900,'Kiełbasa'),1,'',f'Rozgrzej żeliwny garnek na średnio dużym ogniu. Wrzuć {q("sausage","450","g"," kiełbasy")} i {q("flakes","1 ¼","łyżeczki"," płatków chili")}. Smaż przez 10–15 minut i rozdrabniaj mięso łyżką, aż się zrumieni.'),
   (None,1,'',f'Zmierz termometrem najgrubszy kawałek {i("sausage","kiełbasy")}: wieprzowa musi mieć 71°C, a drobiowa 74°C. Przełóż ją na talerz i wylej tłuszcz.'),
   (('bacon',600,'Boczek'),2,'',f'Zmniejsz ogień do średniego i smaż {q("bacon","4","plastry"," boczku")} w tym samym garnku przez około 10 minut, aż będzie chrupiący.'),
   (('onion',300,'Cebula'),3,'',f'Odlej większość tłuszczu, a kilka łyżek zostaw w garnku razem z boczkiem. Dodaj {q("onion","1","", " "+noun("cebulę|cebule|cebul|cebuli",0))} i {q("garlic","1","łyżkę"," czosnku")}. Smaż około 5 minut, aż cebula zmięknie i się zeszkli.'),
   (None,4,'',f'Wlej {q("broth","5","puszek"," bulionu")} (<span class="litres">około 2 l</span>), zwiększ ogień do dużego i zagotuj.'),
   (('potato',1200,'Ziemniaki'),4,'',f'Dodaj {q("potato","6",""," "+noun("ziemniak|ziemniaki|ziemniaków|ziemniaka",2))} do wrzącego bulionu i gotuj łagodnie przez około 20 minut, aż widelec wejdzie w nie bez oporu.'),
   (None,4,'',f'Zmniejsz ogień do średniego. Wmieszaj {q("cream","240","ml"," śmietanki")}, podsmażoną {i("sausage","kiełbasę")} i {q("spinach","¼","pęczka"," szpinaku lub jarmużu")}. Gotuj kilka minut, aż liście zmiękną, a kiełbasa będzie gorąca. Podawaj od razu.')],
  notes=[('Podawaj z','Chrupiącym chlebem do bulionu i ostrą zieloną sałatą, która przełamie śmietankę.'),('Przechowywanie','Rozlej do płytkich pojemników i wstaw do lodówki w ciągu dwóch godzin. Zjedz w ciągu trzech dni, odgrzaną do 74°C.'),('Mrożenie','Możesz ją mrozić do trzech miesięcy. Rozmroź przez noc w lodówce, a potem odgrzej do 74°C.')],
  source='Na podstawie przepisu „Super-Delicious Zuppa Toscana” z Allrecipes. Składniki są te same, a jarmuż jest drugą możliwością; kroki napisano od nowa.'))

futo=dict(id='futomaki',cls='roll',file='futomaki_sushi.html',img='roll',other='zuppa',total=45,base=4,date='2024-03-25',iso=('PT25M','PT20M','PT45M'),og='og-futomaki.jpg',ogalt={'en':'Futomaki rolls in a row on a wooden board, the first one cut open to show rice, omelette, crab stick and pickles.','pl':'Rolki futomaki w rzędzie na drewnianej desce, pierwsza przekrojona: ryż, omlet, paluszek krabowy i marynaty.'},
 lanes=[('pot','pot',0,20,'rice'),('cool','cool',20,0,''),('board','board',20,25,''),('free','free',0,20,'')],
 en=dict(name='Futomaki Sushi',go='Roll the sushi',with_='Shrimp, crab stick, avocado, tamagoyaki',meta='45 min plus cooling, makes 4 rolls',
  title='Futomaki Sushi | Cook Book Chronicles',
  desc='Futomaki sushi: thick rolls with shrimp, crab stick, cucumber, avocado and tamagoyaki. Ingredients, six short steps, 45 mins plus time to cool the rice.',
  ogd='Thick sushi rolls with shrimp, crab stick, cucumber, avocado and tamagoyaki. Ingredients, six short steps, 45 mins plus time to cool the rice.',
  ld='Thick sushi rolls with shrimp, crab stick, cucumber, avocado and tamagoyaki.',cat='Main course',cui='Japanese',yield_='4 rolls',base_='4 rolls',
  alt='One cut futomaki roll from above: rice in seaweed around omelette, crab stick, cucumber and pickles.',
  lede='Thick rolls with shrimp, crab stick, cucumber, avocado and tamagoyaki. Cool the rice fully before you roll it.',
  forms='roll|rolls',fm=('Fewer rolls','More rolls'),
  note='The amount of salt stays the same above 4 rolls. Adjust it to your taste, and try the rice before you roll it.',
  times=('25 mins','20 mins','45 mins plus cooling'),
  ings=[ingr('rice','2','cup','2~cups',' sushi rice'),ingr('nori','4','sheet','4~sheets',' nori (seaweed)'),ingr('shrimp','8','','8',' cooked shrimp, peeled and deveined'),
   ingr('crab','4','','4',' imitation crab stick'+s('s')),ingr('cucumber','1','','1',' cucumber'+s('s',True)+', julienned'),ingr('avocado','1','','1',' avocado'+s('s',True)+', sliced'),
   ingr('tamago','4','slice','4~slices',' tamagoyaki (Japanese rolled omelette)'),ingr('vinegar','2','tbsp','2~tablespoons',' rice vinegar'),ingr('sugar','1','tbsp','1~tablespoon',' sugar'),ingr('salt','0.5','tsp','½~teaspoon',' salt',True)],
  lanes=[('Pot','Cook the rice'),('Cooling','Rice, to room temperature'),('Board','Cut the fillings, roll and slice'),('Free','20 minutes while the rice cooks')],
  lanenote='The recipe gives no time for cooling, only the goal: room temperature. Set the time your rice needs and the whole plan moves.',
  cool='The rice cools for',
  steps=[
   (('rice',1200,'Rice'),0,'Cook the sushi rice',f'Cook {q("rice","2","cups"," of sushi rice")} according to the package instructions, about 20 minutes.'),
   (None,1,'Cook the sushi rice',f'Mix {q("vinegar","2","tablespoons"," of rice vinegar")}, {q("sugar","1","tablespoon"," of sugar")} and {q("salt","½","teaspoon"," of salt")} in a small bowl and fold the mixture into the cooked rice. Take the rice out of the pot and cool it to room temperature, ideally within an hour.'),
   (None,2,'Arrange the fillings',f'Cut {q("cucumber","1",""," cucumber"+s("s",True))} into matchsticks and slice {q("avocado","1",""," avocado"+s("s",True))}.'),
   (None,2,'Place a sheet',f'Place a sheet of {i("nori","nori")} on a bamboo mat. With wet hands, spread a thin, even layer of {i("rice","rice")} over the nori and leave a small border at the top.'),
   (None,2,'Arrange the fillings',f'Arrange the fillings across the rice. For <span class="yield" data-forms="roll|rolls">4 rolls</span> you have {q("shrimp","8",""," shrimp")}, {q("crab","4",""," crab stick"+s("s"))}, {q("tamago","4","slices"," of tamagoyaki")}, the {i("cucumber","cucumber")} and the {i("avocado","avocado")}.'),
   (None,2,'Roll the sushi',f'Roll the sushi tightly with the mat, pressing gently as you go. Seal the edge of the {i("nori","nori")} with a little water and slice the roll with a sharp wet knife.')],
  notes=[('Serve with','Pickled ginger, wasabi and soy sauce for dipping. Miso soup and edamame turn it into a full meal.'),('Storing','Put leftovers in the fridge in an airtight container, ideally within an hour, and eat them within 24 hours. The rice hardens, so the rolls are best on the same day.')],
  source='Recipe written up from home practice. It follows no single published source.'),
 pl=dict(name='Futomaki',go='Zwiń sushi',with_='Krewetki, paluszki krabowe, awokado, tamagoyaki',meta='45 min i czas studzenia, 4 rolki',
  title='Futomaki | Cook Book Chronicles',
  desc='Futomaki: grube rolki sushi z krewetkami, paluszkami krabowymi, ogórkiem, awokado i tamagoyaki. Składniki, sześć krótkich kroków, 45 min i czas studzenia ryżu.',
  ogd='Grube rolki sushi z krewetkami, paluszkami krabowymi, ogórkiem, awokado i tamagoyaki. Składniki, sześć krótkich kroków, 45 min i czas studzenia ryżu.',
  ld='Grube rolki sushi z krewetkami, paluszkami krabowymi, ogórkiem, awokado i tamagoyaki.',cat='Danie główne',cui='Japońska',yield_='4 rolki',base_='4 rolek',
  alt='Przekrojona rolka futomaki z góry: ryż w wodoroście wokół omletu, paluszka krabowego, ogórka i marynat.',
  lede='Grube rolki z krewetkami, paluszkami krabowymi, ogórkiem, awokado i tamagoyaki. Ryż musi całkiem ostygnąć, zanim zaczniesz zwijać.',
  forms='rolka|rolki|rolek',fm=('Mniej rolek','Więcej rolek'),
  note='Powyżej 4 rolek ilość soli już nie rośnie. Dopasuj ją do smaku i spróbuj ryżu, zanim zaczniesz zwijać.',
  times=('25 min','20 min','45 min i czas studzenia'),
  ings=[ingr('rice','2','cup','470~ml',' ryżu do sushi'),ingr('nori','4','sheet','4~arkusze',' nori (wodorostów)'),ingr('shrimp','8','','8',' '+noun('ugotowana krewetka|ugotowane krewetki|ugotowanych krewetek|ugotowanej krewetki',2)+', bez pancerza i jelita'),
   ingr('crab','4','','4',' '+noun('paluszek krabowy (surimi)|paluszki krabowe (surimi)|paluszków krabowych (surimi)|paluszka krabowego (surimi)',1)),ingr('cucumber','1','','1',' '+noun('ogórek|ogórki|ogórków|ogórka',0)+', w słupki'),ingr('avocado','1','','1',' awokado, w plasterkach'),
   ingr('tamago','4','slice','4~plastry',' tamagoyaki (japońskiego zwijanego omletu)'),ingr('vinegar','2','tbsp','2~łyżki',' octu ryżowego'),ingr('sugar','1','tbsp','1~łyżka',' cukru'),ingr('salt','0.5','tsp','½~łyżeczki',' soli',True)],
  lanes=[('Garnek','Ugotuj ryż'),('Studzenie','Ryż, do temperatury pokojowej'),('Deska','Pokrój dodatki, zwiń i potnij rolki'),('Wolne','20 minut, gdy gotuje się ryż')],
  lanenote='Przepis nie podaje czasu studzenia, tylko cel: temperaturę pokojową. Ustaw czas, jakiego potrzebuje twój ryż, a przesunie się cały plan.',
  cool='Ryż stygnie przez',
  steps=[
   (('rice',1200,'Ryż'),0,'',f'Ugotuj {q("rice","470","ml"," ryżu do sushi")} zgodnie z instrukcją na opakowaniu, około 20 minut.'),
   (None,1,'',f'W małej misce wymieszaj {q("vinegar","2","łyżki"," octu ryżowego")}, {q("sugar","1","łyżkę"," cukru")} i {q("salt","½","łyżeczki"," soli")} i delikatnie połącz z ugotowanym ryżem. Przełóż ryż z garnka i ostudź go do temperatury pokojowej, najlepiej w ciągu godziny.'),
   (None,2,'',f'Pokrój {q("cucumber","1",""," "+noun("ogórek|ogórki|ogórków|ogórka",0))} w słupki, a {q("avocado","1",""," awokado")} w plasterki.'),
   (None,2,'',f'Połóż arkusz {i("nori","nori")} na macie bambusowej. Mokrymi dłońmi rozprowadź na nim cienką, równą warstwę {i("rice","ryżu")} i zostaw wąski margines u góry.'),
   (None,2,'',f'Ułóż dodatki w poprzek ryżu. Na <span class="yield" data-forms="rolkę|rolki|rolek">4 rolki</span> masz {q("shrimp","8",""," "+noun("krewetkę|krewetki|krewetek|krewetki",2))}, {q("crab","4",""," "+noun("paluszek surimi|paluszki surimi|paluszków surimi|paluszka surimi",1))}, {q("tamago","4","plastry"," tamagoyaki")}, {i("cucumber","ogórek")} i {i("avocado","awokado")}.'),
   (None,2,'',f'Zwiń ciasno rolkę za pomocą maty, lekko ją dociskając. Sklej brzeg {i("nori","nori")} odrobiną wody i pokrój rolkę ostrym, mokrym nożem.')],
  notes=[('Podawaj z','Marynowanym imbirem, wasabi i sosem sojowym do maczania. Z zupą miso i edamame to pełny posiłek.'),('Przechowywanie','Resztę włóż do lodówki w szczelnym pojemniku, najlepiej w ciągu godziny, i zjedz w ciągu 24 godzin. Ryż twardnieje, więc rolki najlepiej zjeść tego samego dnia.')],
  source='Przepis spisany z domowej praktyki. Nie opiera się na jednym opublikowanym źródle.'))
REC={'zuppa':zuppa,'futomaki':futo}

def url(L,page): # page: 'home' or recipe id
    if page=='home': return '' if L['code']=='en' else 'pl/'
    return ('recipes_list/' if L['code']=='en' else 'pl/')+REC[page]['file']
def head(L,page,up,title,desc,ogt,ogd,ogimg,alt,typ,ld,scripts,sheet=''):
    o=pl if L is en else en; here=SITE+url(L,page)
    loc=('en_US','pl_PL') if L is en else ('pl_PL','en_US')
    return f'''<!DOCTYPE html>
<html lang="{L['code']}">

<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="{CSP}">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <meta name="description" content="{desc}">
    <meta property="og:title" content="{ogt}">
    <meta property="og:description" content="{ogd}">
    <meta property="og:type" content="{typ}">
    <meta property="og:locale" content="{loc[0]}">
    <meta property="og:url" content="{here}">
    <meta property="og:image" content="{SITE}images/{ogimg}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="{alt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="theme-color" content="#91e3e5" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="#002429" media="(prefers-color-scheme: dark)">
    <link rel="canonical" href="{here}">
    <link rel="alternate" hreflang="en" href="{SITE+url(en,page)}">
    <link rel="alternate" hreflang="pl" href="{SITE+url(pl,page)}">
    <link rel="icon" href="{up}favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="{up}apple-touch-icon.png">
    <link rel="preload" as="font" type="font/woff2" href="{up}fonts/young-serif.woff2" crossorigin>
    <link rel="stylesheet" href="{up}styles.css">
{sheet}    <script src="{up}site.js"></script>
{''.join(f'    <script defer src="{up}{n}"></script>{chr(10)}' for n in scripts)}    <script type="application/ld+json">
{chr(10).join('    '+l for l in json.dumps(ld,ensure_ascii=False,indent=4).split(chr(10)))}
    </script>
</head>
'''
def footer(L,up,extra=''):
    return f'''    <footer>
        <img src="{up}images/dusk-1600.webp" srcset="{up}images/dusk-900.webp 900w, {up}images/dusk-1600.webp 1600w, {up}images/dusk-2000.webp 2000w" sizes="(min-width: 700px) 100vw, 200vw" width="2000" height="880" loading="lazy" alt="">
        <div>
            {extra}{L['colo']}
        </div>
    </footer>
</body>

</html>
'''
def lang(L,page,up):
    o=pl if L is en else en
    href=up+(url(o,page) or 'index.html'); href=href if not href.endswith('/') else href+'index.html'
    return f'<a class="lang" href="{href}" hreflang="{o["code"]}" lang="{o["code"]}" aria-label="{L["switch"][1]}, {L["switch"][0]}">{L["switch"][1]}</a>'
def home(L):
    up='' if L is en else '../'; base='recipes_list/' if L is en else ''
    ld={"@context":"https://schema.org","@type":"ItemList","itemListElement":[{"@type":"ListItem","position":n+1,"url":SITE+url(L,k)} for n,k in enumerate(REC)]}
    h=head(L,'home',up,L['home_title'],L['home_desc'],L['home_title'],L['home_desc'],'og-zuppa.jpg',zuppa[L['code']]['alt'],'website',ld,['when.js','book.js'])
    h+=f'''
<body class="home">
    <header class="bar"><h1>{L['site']}</h1>{lang(L,'home',up)}</header>

    <main class="book">
'''
    for n,(k,r) in enumerate(REC.items()):
        t=r[L['code']]; a,_,b=t['name'].partition(' ')
        open_=r['id']=='futomaki'
        h+=f'''        <article class="spread {r['cls']}" id="{k}">
            <div class="page">
                <div class="dish"><img src="{up}images/{r['img']}-page-1320.webp" srcset="{up}images/{r['img']}-page-700.webp 700w, {up}images/{r['img']}-page-1320.webp 1320w" sizes="(min-width: 900px) 50vw, 100vw" width="1320" height="1553" fetchpriority="{'high' if n==0 else 'low'}" alt="{r.get('ogalt',{}).get(L['code'],t['alt'])}"></div>
            </div>
            <div class="page">
                <h2>{t['name']}</h2>
                <p class="with">{t['with_']}</p>
                <p class="meta">{t['meta']}</p>
                <div class="when" data-total="{r['total']}"{f' data-open="{L["start"]}"' if open_ else ''}>
                    <p><label>{L['eat']} <select><option>19:00</option></select></label> <span><span>{L['before'] if open_ else L['start']}</span> <output>{'18:15' if open_ else '17:45'}</output></span></p>
                    <p class="hint"></p>
                </div>
                <a class="go" href="{base}{r['file']}">{t['go']}</a>
            </div>
        </article>
'''
    h+=f'''        <nav class="tabs" aria-label="{L['recipes']}">
'''+''.join(f'            <a href="#{k}">{r[L["code"]]["name"]}</a>\n' for k,r in REC.items())+f'''        </nav>
    </main>

{footer(L,up)}'''
    return h
def recipe(L,r):
    up='../'; c=L['code']; t=r[c]; k=r['id']; o=REC[r['other']]; ot=o[c]; open_=k=='futomaki'
    ld={"@context":"https://schema.org","@type":"Recipe","name":t['name'],"description":t['ld'],"image":SITE+'images/'+r['og'],"author":{"@type":"Person","name":"NetBr3ak"},"datePublished":r['date'],"inLanguage":c,"recipeCategory":t['cat'],"recipeCuisine":t['cui'],"prepTime":r['iso'][0],"cookTime":r['iso'][1],"totalTime":r['iso'][2],"recipeYield":t['yield_']}
    def li(g):
        ns=' data-noscale' if g['ns'] else ''
        return f'''                    <li data-qty="{g['qty']}" data-unit="{g['unit']}"{ns} data-ing="{g['ing']}">
                        <label><input type="checkbox"><span><span class="qty"><b>{g['n']}</b>{' '+g['u'] if g['u'] else ''}</span>{g['rest']}</span></label>
                    </li>
'''
    ings=''.join(li(g) for g in t['ings'])
    plain=[words(x) for x in re.findall(r'<li[^>]*>(.*?)</li>',ings,re.S)]
    if L is en: plain=[x.replace('1 ¼','1 1/4').replace('¼','1/4') if not x.startswith('4 slices') else x for x in plain]; plain=[x.replace('½ teaspoon','1/2 teaspoon') for x in plain]
    ld["recipeIngredient"]=plain
    ld["recipeInstructions"]=[{"@type":"HowToStep","text":words(x[3])} for x in t['steps']]
    steps=''
    for f,part,was,st in t['steps']:
        a=f' data-timer="{f[1]}" data-clock="{f[0]}" data-name="{f[2]}"' if f else ''
        # data-was: how the step of the first version began, so that its ticks can be moved over.
        steps+=f'''                    <li>
                        <div class="leg" data-part="{part}"{a}{f' data-was="{was}"' if was else ''}>
                            <label><input type="checkbox"><span>{st}</span></label>
                        </div>
                    </li>
'''
    lanes=''.join(f'''                <div role="listitem" class="{g[1]}" data-from="{g[2]}" data-len="{g[3]}"{f' data-clock="{g[4]}"' if g[4] else ''}{f' data-lane="{x[0]}"' if x[0] else ''}><time></time><i></i><span>{x[1]}</span></div>
''' for g,x in zip(r['lanes'],t['lanes']))
    cool=f'''            <p class="cooling"><span>{t['cool']}</span> <button type="button" data-cool="-10" aria-label="{L['fewer']}">&minus;</button><output></output><button type="button" data-cool="10" aria-label="{L['more']}">+</button></p>
''' if open_ else ''
    h=head(L,k,up,t['title'],t['desc'],t['name'],t['ogd'],r['og'],r.get('ogalt',{}).get(c,t['alt']),'article',ld,(['steam.js'] if k=='zuppa' else [])+['quantities.js','when.js','recipe.js','cooking.js'],f'    <link rel="stylesheet" href="{up}recipe.css">\n')
    h+=f'''
<body class="recipe {r['cls']}" data-recipe="{k}">
    <header class="bar"><a href="{'../index.html' if L is en else 'index.html'}#{k}">{L['site']}</a>{lang(L,k,up)}</header>

    <nav class="strip" aria-label="{L['nav']}">
        <a href="#ingredients">{L['ing']} <span></span></a>
        <a href="#directions">{L['steps']} <span></span></a>
    </nav>
    <main>
        <div class="table">
            <h1>{t['name']}</h1>
            <p class="lede">{t['lede']}</p>
            <div class="when" data-total="{r['total']}"{f' data-open="{L["Start"]}"' if open_ else ''}>
                <p><label>{L['want']} <select><option>19:00</option></select></label></p>
                <p><span>{L['Before'] if open_ else L['Start']}</span> <output>{'18:15' if open_ else '17:45'}</output></p>
                <p class="hint"></p>
                <a class="go" href="#cook">{L['cook']}</a>
            </div>
            <div class="dish">
                <img src="../images/{r['img']}-800.webp" width="1200" height="1200" srcset="../images/{r['img']}-480.webp 480w, ../images/{r['img']}-800.webp 800w, ../images/{r['img']}-1200.webp 1200w" sizes="(min-width: 900px) 44vw, 90vw" fetchpriority="high" alt="{t['alt']}">
            </div>
        </div>

        <div class="sheet">
            <section class="plan" aria-label="{L['plan']}">
                <div role="list" class="lanes" data-total="{r['total']}"{' data-open' if open_ else ''}>
{lanes}                <div role="listitem" class="end"><time></time><span>{L['serve']}</span></div>
                </div>
{cool}                <p class="lanenote">{t['lanenote']}</p>
                <p class="lanenote guess" hidden>{L['guess'].format(t['base_'])}</p>
            </section>

            <section id="ingredients" aria-label="{L['ing']}">
                <div>
                <p class="portions" data-yield="{r['base']}" data-forms="{t['forms']}"><output class="count">{r['base']}</output> <span>{t['yield_'].split()[1]}</span></p>
                <div class="controls">
                    <button type="button" data-delta="-1" aria-label="{t['fm'][0]}">&minus;</button>
                    <button type="button" data-delta="1" aria-label="{t['fm'][1]}">+</button>
                    <button class="plain" type="button" data-units aria-pressed="false">{L['metric']}</button>
                </div>
                <ul class="ingredients">
{ings}                </ul>
                <p class="note">{t['note']}</p>
                </div>
            </section>

            <section class="work">
                <h2 id="directions">{L['directions']}</h2>
                <dl class="times">
'''+''.join(f'                    <div><dt>{a}</dt><dd>{b}</dd></div>\n' for a,b in zip(L['times'],t['times']))+f'''                </dl>
                <ol class="path">
{steps}                </ol>
                <div class="done" role="status" hidden>
                    <h2>{L['done']}</h2>
                    <p></p>
                    <button type="button">{L['again']}</button>
                </div>
            </section>

            <section class="notes" aria-label="{L['notes']}">
'''+''.join(f'                <div><h2>{a}</h2>\n                <p>{b}</p></div>\n' for a,b in t['notes'])+f'''            </section>
        </div>

        <aside class="next {o['cls']}">
            <h2>{ot['name']}</h2>
            <a class="go" href="{o['file']}">{ot['go']}</a>
            <div class="dish">
                <img src="../images/{o['img']}-800.webp" width="1200" height="1200" srcset="../images/{o['img']}-480.webp 480w, ../images/{o['img']}-800.webp 800w, ../images/{o['img']}-1200.webp 1200w" sizes="(min-width: 900px) 34vw, 70vw" loading="lazy" alt="">
            </div>
        </aside>
    </main>

{footer(L,up,f"<p>{t['source']}</p>{chr(10)}            ")}'''
    return h
out={'index.html':home(en),'pl/index.html':home(pl)}
for r in REC.values(): out['recipes_list/'+r['file']]=recipe(en,r); out['pl/'+r['file']]=recipe(pl,r)
def bind(t): # no one-letter Polish word at the end of a line
    a,b=t.split('<body',1)
    return a+'<body'+re.sub(r'>[^<]+',lambda m: re.sub(r'(?<![\w])([aiouwzAIOUWZ])\s+','\\1\u00a0',m[0]),b)
for p,t in out.items(): out[p]=bind(t) if p.startswith('pl/') else t
if '--check' in sys.argv:
    stale=[p for p,t in out.items() if (ROOT/p).read_text('utf8')!=t]
    sys.exit(f'Run python3 build/pages.py, these differ: {", ".join(stale)}' if stale else 0)
for p,t in out.items(): (ROOT/p).write_text(t,'utf8')
