/** قيمة متغير لون CSS بصيغة rgb، مهما كانت صيغته الأصلية (oklch، color-mix...) */
export function cssColor(name: string): string {
  const probe = document.createElement('i')
  probe.style.color = `var(${name})`
  document.body.append(probe)
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = getComputedStyle(probe).color
  probe.remove()
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return `rgb(${r},${g},${b})`
}
