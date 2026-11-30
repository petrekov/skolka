# Hry pro školku

Webové minihry pro interaktivní tabuli (děti 5 let). React + Vite, nasazeno na Vercelu.

## Mikulášská výprava (`/mikulas`)

1. **Dopis** – Mikulášův dopis, kde jsou místo slov obrázky. Dotykem na obrázek se ukáže slovo.
   Hudba: E. Grieg – V jeskyni krále hor (syntetizovaná).
2. **Tanec s čertem** – 3 minuty čertovské polky, čert ukazuje pózy, děti je opakují
   (🐢/🐇 přepíná, jak dlouho čert drží pózu).
3. **Rozfoukání ohně** – 1 minuta, oheň se postupně rozhoří (děti foukají, nic se neměří).
4. **Míchání kotlíku** – děti krouží rukama po tabuli (nebo ve vzduchu a učitelka zapne
   „míchat samo“). Lektvar mění barvu, až je hotový.
5. **Finále** – čert vrátil košík.

### Ovládání pro učitelku
Panel vpravo: domů, zpět, čísla stanovišť, znovu, dál, zvuk, celá obrazovka.
Klávesy: ← → (stanoviště), F (celá obrazovka), M (ztlumit).
Přehled všech póz čerta: `/mikulas/pozy`.

### Vlastní hudba
Veškerá hudba se generuje v prohlížeči. Pokud chcete jinou, nahrajte MP3 do `public/audio/`:
`dopis.mp3`, `tanec.mp3`, `ohen.mp3`, `kotlik.mp3`, `konec.mp3` – použije se automaticky.

## Vývoj
```
npm install
npm run dev
```
