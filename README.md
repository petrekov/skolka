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

## Vývoj
```
npm install
npm run dev
```
