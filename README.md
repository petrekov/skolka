# Hry pro školku

Webové minihry pro interaktivní tabuli (děti 5 let). React + Vite, nasazeno na Vercelu.

## Mikulášská výprava (otevře se rovnou na adrese webu)

1. **Dopis od Lucifera** – uvítací dopis pro třídu Chobotniček na ohořelém papyru (2 stránky).
   Některá slova jsou obrázky, dotykem se ukáže slovo. Hudba: Grieg – V jeskyni krále hor.
2. **Rozfoukání čertovského ohně** – 40 s, oheň v pekelném ohništi se postupně rozhoří
   (děti foukají do tabule, nic se neměří). Hudba: závěr Offenbachova kankánu.
3. **Zpráva od Lucifera** – už je mu teplo, radostí skáče a zve děti k tanci.
4. **Tanec s čertem** – 1,5 min na Griegova Krále hor: začne pomalu, s hudbou zrychlují
   i pózy a na konci je chaos (pózy se střídají podle naměřeného tempa nahrávky).
5. **Míchání lektvaru** – děti krouží rukama po tabuli (nebo ve vzduchu a učitelka zapne
   „Míchat samo“). Lektvar mění barvu, přísady se rozpouštějí.
6. **Finále**.

Zvuk se rozjede po prvním dotyku tabule (prohlížeče jinak hudbu nepustí).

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
i malé bílé mezery mezi rukou a tělem). Kotlík má otvor vybarvený #00FF00 a
`node scripts/chroma-hole.mjs public/img/ui/kotel.webp` z něj udělá průhlednou díru a vypíše její rozměry.

### Hudba
Nahrávky v `public/audio/` jsou volné dílo (public domain) z Wikimedia Commons:
- `tanec.mp3` – J. Offenbach: Orfeus v podsvětí, předehra – kankán (Musopen, CC PD Dedication)
- `grieg.mp3` – E. Grieg: V jeskyni krále hor (Musopen Symphony Orchestra, public domain)

Když nahrávka chybí, hra si hudbu syntetizuje sama v prohlížeči.

## Vývoj
```
npm install
npm run dev
```
