// Předpočítaný odraz na vodě (aby to tabule nemusela počítat maskami za běhu):
// vezme část obrázku nad hladinou, převrátí ji, ztmaví do modra a nechá ji směrem
// od hladiny vyblednout.
// node scripts/reflect.mjs <in.webp> <out.webp> <sink> [cut.webp]
//   sink = jaký podíl výšky předmětu je pod vodou (0..1)
//   cut  = (volitelně) uloží i samotný předmět, jehož část pod hladinou zmizí ve vodě
import sharp from 'sharp'

sharp.cache(false)
const [, , input, output, sinkArg, cutOut] = process.argv
const sink = Number(sinkArg ?? 0.2)

const img = sharp(input).ensureAlpha()
const { width, height } = await img.metadata()
const above = Math.max(1, Math.round(height * (1 - sink)))
const { data } = await sharp(input)
  .ensureAlpha()
  .extract({ left: 0, top: 0, width, height: above })
  .flip()
  .raw()
  .toBuffer({ resolveWithObject: true })

for (let y = 0; y < above; y++) {
  const u = y / above
  const fade = Math.max(0, 1 - u / 0.75) ** 1.4 * 0.55 // u = vzdálenost od hladiny
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4
    // do barvy noční řeky
    data[i] = data[i] * 0.45 + 18
    data[i + 1] = data[i + 1] * 0.5 + 30
    data[i + 2] = data[i + 2] * 0.55 + 70
    data[i + 3] = data[i + 3] * fade
  }
}

await sharp(data, { raw: { width, height: above, channels: 4 } })
  .webp({ quality: 70, alphaQuality: 60 })
  .toFile(output)
console.log(output, width, above)

if (cutOut) {
  const full = await sharp(input).ensureAlpha().raw().toBuffer()
  const deep = Math.max(1, height - above)
  for (let y = above; y < height; y++) {
    const u = (y - above) / deep // 0 = hladina, 1 = spodek
    const keep = Math.max(0, 1 - u / 0.45) * 0.6
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      full[i] = full[i] * 0.55 + 14
      full[i + 1] = full[i + 1] * 0.6 + 26
      full[i + 2] = full[i + 2] * 0.65 + 60
      full[i + 3] = full[i + 3] * keep
    }
  }
  const tmp = cutOut + '.tmp.webp'
  await sharp(full, { raw: { width, height, channels: 4 } }).webp({ quality: 82, alphaQuality: 80 }).toFile(tmp)
  const fsm = await import('node:fs')
  fsm.renameSync(tmp, cutOut)
  console.log(cutOut)
}
