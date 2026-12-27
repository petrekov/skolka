# Hry pro školku

Webové minihry pro interaktivní tabuli (děti 5 let). React + Vite, nasazeno na Vercelu.

Na úvodní obrazovce se vybírá hra.

## Čertovský úkol (`/mikulas`)

1. **Dopis od Lucifera** – uvítací dopis pro třídu Chobotniček na ohořelém papyru (2 stránky).
   Některá slova jsou obrázky, dotykem se ukáže slovo. V pozadí tichý ambient.
2. **Rozfoukání čertovského ohně** – 40 s, oheň v pekelném ohništi se postupně rozhoří
   (děti foukají do tabule, nic se neměří). Hudba: kouzelný valčík, zrychluje s ohněm.
3. **Zpráva od Lucifera** – už je mu teplo, radostí skáče a zve děti k tanci.
4. **Tanec s čertem** – 1,5 min na Griegova Krále hor: začne pomalu, s hudbou zrychlují
   i pózy a na konci je chaos (pózy se střídají podle naměřeného tempa nahrávky).
5. **Finále** – Lucifer prohlásí děti za své čestné čertíky.

Zvuk se rozjede po prvním dotyku tabule (prohlížeče jinak hudbu nepustí).

## Vánoce (`/vanoce`, pracovní název, rozpracováno)
Ježíšek přivede kamarády z jiných zemí, kteří také nosí dárky. Každý se představí krátkou zprávou
a dá dětem úkol:
1. **Ježíšek** – uvítání (text zatím zástupný).
2. **Děda Mráz (Rusko)** – ztratil hůlku mrazilku → **foukání sněhu** do lesa (40 s, vánice; les
   postupně prochází 4 fázemi od holého po zasněžený).
3. **Befana (Itálie)** – přilétá 6. ledna, dárky do punčoch → **let na koštěti**: děti rukou ve
   vzduchu kreslí dráhu (13 drah: vlnky, kopce, kruh, zuby, kolečka, smyčky, osmička, spirála,
   hvězda…) – hrubá motorika.
4. **Joulupukki (Finsko)** – hora Korvatunturi ve tvaru ucha je zanesená → každé dítě vezme prstem
   jeden z 23 kousků nepořádku a přenese ho do košíku.
5. **Tió de Nadal (Katalánsko)** – rytmická ozvěna: polínko zabubnuje, děti zopakují tleskáním
   (tleskání zní i z reproduktoru), z polínka padají dobroty.
6. **13 skřítků (Island)** – na zasněženém svahu kouká z závějí, zpoza kamenů a keříků 30 čepic
   (různě natočených a zapadlých), skřítek je jen pod 13 z nich. Čepice mají rozestupy, aby žádnou
   úplně nezakryla závěj vepředu, a klepnutí otevře vždy nejbližší zavřenou čepici.
7. **Konec** – všichni dárkonoši u stromku mávají a děkují dětem; tlačítko Konec vrátí domů.

Všechny obrázky Vánoc se po spuštění hry stahují na pozadí (`preload.ts`), aby byly na každém
stanovišti hned vidět.

Nahraný hlas postavy (dabing) stačí uložit jako `public/audio/hlas/<postava>.mp3`
(jezisek, moroz, befana, joulupukki, tio, skritci) – přehraje se u zprávy a hudba se ztiší.

### Slabá tabule – úsporný režim
Když hra běží pod ~35 snímků za sekundu, sama se přepne do úsporného režimu (a zapamatuje si to):
vypne nekonečné ozdobné animace a rozmazané stíny, schová pohyblivou polární záři a sníh kreslí
v nižším rozlišení s méně vločkami. Sníh se i v plném režimu kreslí nanejvýš v ~1 Mpx (na 4K
tabuli dřív 13 Mpx v každém snímku). Ručně: adresa s `?lite=1` (zapnout), `?lite=0` (vypnout),
`?lite=auto` (zase rozhodovat samo). Viz `src/perf.ts`.

Tažení nepořádku v uchu píše polohu přímo do prvku (bez překreslení celé hry při každém pohybu)
a obrázky skřítků se dekódují předem, aby animace vyskočení nezačala dřív než obrázek.

### Ovládání pro učitelku
Panel vpravo: domů, zpět, čísla stanovišť, znovu, dál, zvuk, celá obrazovka.
Klávesy: ← → (stanoviště), F (celá obrazovka), M (ztlumit).

### Grafika
Obrázky jsou vygenerované v ChatGPT jako archy na bílém pozadí (`assets-src/`) a rozstříhané
skriptem, který bílé pozadí zprůhlední:
```
node scripts/slice-sheet.mjs assets-src/arch.png public/img/dopis 4x3 jmeno1,jmeno2,...
```
(mřížka může být i nepravidelná, např. `2,4,2`; `blobs:3` najde 3 samostatné postavy, i když se
překrývají; `MAX_SIDE=1600` pro větší výstup; `HOLE_MIN_AREA=150 HOLE_PURITY=0.15` zprůhlední
i malé bílé mezery mezi rukou a tělem).

Archy na **jednobarevném tmavém** pozadí (vánoční předměty se sněhem) stříhá `key-cut.mjs` –
barvu pozadí vezme z rohů, kusy seřadí po řádcích zleva doprava:
```
node scripts/key-cut.mjs assets-src/v-ui.png public/img/vanoce/ui btn-green,btn-red,round-blue,round-red
```
Vánoční hra má vlastní tlačítka, pergamen a ukazatel (`public/img/vanoce/ui/`, třída `.xmas`).

### Hudba
Nahrávky v `public/audio/` jsou z Wikimedia Commons:
- `tanec.mp3` – J. Offenbach: Orfeus v podsvětí, předehra – kankán (Musopen, CC PD Dedication)
- `grieg.mp3` – E. Grieg: V jeskyni krále hor (Musopen Symphony Orchestra, public domain)
- `rano.mp3` – E. Grieg: Ráno, Peer Gynt (Musopen Symphony, public domain)
- `befana.mp3` – G. Rossini: La Danza (United States Air Force Band – Strolling Strings, public domain)
- `vila.mp3` – P. I. Čajkovskij: Tanec cukrové víly, Louskáček – Russian National Orchestra,
  dir. Vladislav Lavrik (Moskevská konzervatoř), CC BY 3.0, via Wikimedia Commons
- `trepak.mp3` – P. I. Čajkovskij: Trepak, Louskáček – Russian National Orchestra,
  dir. Vladislav Lavrik (Moskevská konzervatoř), CC BY 3.0, via Wikimedia Commons

Když nahrávka chybí, hra si hudbu syntetizuje sama v prohlížeči.

## Tři králové (`/kralove`)

Cesta za hvězdou do Betléma a pak tradice doma. Všechno se ovládá ťuknutím, nic se netahá.
Na začátku se zadá počet dětí (stejná paměť jako ve Vánočních zvycích).

1. **Kolik nás je**
2. **Příběh** – čtyři obrazy: nová hvězda, kdo jsou tři králové, ke komu jdou a proč.
3. **Probuzení králů** – celá třída na krále jemně volá, za 10 vteřin (hvězdičky) se probudí.
4. **Hvězda** – kometa se 8× rozzáří na jiném místě, všichni na ni ukážou a jeden ji ťukne. Čeká, dokud
   ji někdo neťukne, a chytací plocha je velká – kvůli pomalé tabuli.
5. **Karavana** – doplnit barvu deky v řadě (5 vzorů).
6. **Dary** – nejdřív vyprávění, co je zlato, kadidlo a myrha; pak „Co zmizelo?“ pro celou třídu
   (3–5 pokladů) a otázka, který král nese který dar.
7. **Betlém** – král položí dar a vypráví se, odkud je, co nese a proč; pak zvířátka a hvězda.
8. **Jinou cestou** – kdo byl Herodes a proč se mu králové vyhýbají; pak vojáci vykukují zpoza dun
   a karavana jede tam, kde nikdo nebyl (6 kol).
9. **K+M+B** – kdo jsou koledníci a proč píšou svěcenou křídou nade dveře; pak křída sama napíše
    nápis s letopočtem (od března už příští rok) a celá třída píše s ní rukou ve vzduchu.
10. **Koláč** – tolik dílků, kolik je dětí; v jednom z druhé poloviny je mandle → král dne.
11. **Koleda** – v šesti domcích zazní po kouskách My tři králové, pak se zpívá celá. Vlastní nahrávka
    se dá uložit jako `public/audio/tri-kralove.mp3` (jinak hraje klavír podle `src/audio/kralove.ts`).

Hudbu hraje skutečný klavír (`src/audio/piano.ts`): nahrávky Salamander Grand Piano (Yamaha C5),
autor Alexander Holm, licence [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), přes
https://tonejs.github.io/audio/salamander/. Upraveno: převod na mono, zkrácení, vyrovnání hlasitosti
(`node scripts/klavir.mjs <složka s nahrávkami>`) → `public/audio/klavir/<midi>.mp3`.

Vyprávění se čte nahlas, nebo se dá namluvit – když v `public/audio/hlas/` existuje soubor, přehraje
se sám: `kralove-pribeh-1..4.mp3`, `kralove-herodes-1..3.mp3`, `kralove-krida-1..2.mp3`,
`kralove-co-je-zlato.mp3`, `kralove-co-je-kadidlo.mp3`, `kralove-co-je-myrha.mp3`, `kralove-dar-kaspar.mp3`,
`kralove-dar-melichar.mp3`, `kralove-dar-baltazar.mp3`.

Zdroje obrázků jsou v `assets-src/kralove`. Odvozené obrázky (duny, zhasnuté domky, křída) dělá
`node scripts/kralove-derivaty.mjs`.

## Vánoční zvyky (`/zvyky`)
Česká vánoční tradice jako hry pro celou třídu. Na začátku paní učitelka zadá na „kalkulačce“,
kolik je dnes dětí (pamatuje si to – `src/games/zvyky/kids.ts`); podle toho se vykrajuje tolik
perníčků, hází tolik střevíčků a rozkrojí tolik jablíček.
0. **Dopis od Ježíška** – navazuje na minulou hru (kamarádi z jiných zemí) a zve děti poznávat naše
   zvyky. Namluvený hlas: `public/audio/hlas/jezisek-zvyky.mp3`.
1. **Vykrajování perníčků** – každé dítě prstem obtáhne tvar na vyváleném těstě (10 tvarů, stačí
   obtáhnout ~86 % obrysu, tlačítko Vykrojit pro paní učitelku). Perníček přeletí na plech, nakonec
   plech zajede do pece, perníčky se upečou a samy nazdobí polevou.
2. **Pouštění lodiček** – ořechová skořápka pluje po řece, 12 překážek. Hra odpočítá 3-2-1 a ukáže
   HOP! – děti vyskočí (neověřuje se) a lodička překážku přeskočí; po dopadu šplouchnutí, kapky
   a otřes obrazu, celou dobu šumí voda. Na konci se lodičce rozsvítí svíčka.
3. **Lití olova** – z naběračky se 4× vylije olovo a vynoří se tvar (12 tvarů). Pak se setmí a děti
   vybírají z 8 možností, jaké tvary to byly a v jakém pořadí. 5 kol.
4. **Co patří na sváteční stůl?** – prostírání pro nečekaného hosta ve 12 kolech (šupinka pod talíř,
   talíř, ubrousek, příbor, sklenička, vánočka, cukroví, kapr, salát, svíčka). Vždy přijedou tři
   věci – jedna patří na stůl, dvě jsou legrační (bota, kachnička, ponožka…) a dostanou vtipnou
   odpověď. Na konci někdo zaklepe a nakoukne zmrzlé koťátko.
4½. **Rozkrajování jablíčka** – vlevo leží půlka jablíčka (červená/zelená/žlutá, hvězdička s 5/6/7 cípy),
   vpravo tři na výběr – dítě ťukne na tu, která k ní patří (ostatní se liší barvou i počtem jadérek). Za každou dvojici vyletí jadérka na nebe a skládají souhvězdí Chobotničky
   (kresba chobotničky z GPT, 93 hvězd nalezených skriptem scripts/find-stars.mjs se rozdělí mezi tolik jablíček, kolik je dětí; s posledním je souhvězdí celé).
5. **Házení střevíčkem** – každé dítě klepne, střevíček odletí ke dveřím a dopadne na jednom
   z 20 kouzelných míst (dračí hrad, země dinosaurů, ufonský talíř, Měsíc, pirátská loď…), každé
   s vlastní hudbou a nápisem „Skončil jsi …“. Místa se neopakují (při víc než 20 dětech se zamíchají znovu).
6. **Zlaté prasátko** – z dálky na děti letí dárky a jídlo; před jídlem se skrčí, dárky chytají.
   Nakonec se zjeví obří zlaté prasátko.
7. **Koleda** – Půjdem spolu do Betléma. Hraje klavírní nahrávka `public/audio/betlem.mp3`
   (karaoke bez zpěvu, dodaná paní učitelkou).

Hudba Vánočních zvyků je vlastní, syntetizovaná v prohlížeči (`src/audio/places.ts`): každé
stanoviště i každé z 20 míst střevíčku má svou skladbu a místa navíc nepřetržitý zvukový podklad
(vítr, oheň, voda, dav, hučení strojů…) a občasné zvuky (zařinčení na hradě, zabručení draka, rackové…).

Výkon: všechny animace jsou jen `transform`/`opacity` (žádné rozmazání), při pohybu prstem se
nepřekresluje celá stránka a nikde se netahá – jen klepe (obtahování perníčku jen přepisuje
jednu SVG čáru).

Obrys perníčků pro obtahování se počítá z obrázků:
```
node scripts/contour.mjs public/img/zvyky/pernik src/games/zvyky/obrysy.json 140
```

## Vývoj
```
npm install
npm run dev
```
