# Hry pro školku

Webové minihry pro interaktivní tabuli (děti 5 let). React + Vite, nasazeno na Vercelu.

## Mikulášská výprava (`/mikulas`)

1. **Dopis od Lucifera** – uvítací dopis pro třídu Chobotniček na ohořelém papyru (2 stránky).
   Některá slova jsou obrázky, dotykem se ukáže slovo. Hudba: Grieg – V jeskyni krále hor.
2. **Tanec s čertem** – 1,5 minuty na Offenbachův kankán, čert ukazuje 12 póz, děti je opakují
   (🐢/🐇 přepíná, jak dlouho čert drží pózu; před změnou se ukáže další póza).
3. **Rozfoukání čertovského ohně** – 40 s, oheň v pekelném ohništi se postupně rozhoří
   (děti foukají do tabule, nic se neměří). Hudba: závěr Krále hor.
4. **Míchání kotlíku** – děti krouží rukama po tabuli (nebo ve vzduchu a učitelka zapne
   „míchat samo“). Lektvar mění barvu, až je hotový.
5. **Finále**.

### Ovládání pro učitelku
Panel vpravo: domů, zpět, čísla stanovišť, znovu, dál, zvuk, celá obrazovka.
Klávesy: ← → (stanoviště), F (celá obrazovka), M (ztlumit).

### Grafika
Obrázky jsou vygenerované v ChatGPT jako archy na bílém pozadí (`assets-src/`) a rozstříhané
skriptem, který bílé pozadí zprůhlední:
```
node scripts/slice-sheet.mjs assets-src/arch.png public/img/dopis 4x3 jmeno1,jmeno2,...
```
(mřížka může být i nepravidelná, např. `2,4,2`; `MAX_SIDE=1600` pro větší výstup).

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
