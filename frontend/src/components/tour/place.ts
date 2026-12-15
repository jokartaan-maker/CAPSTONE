export interface Box { top: number; left: number; width: number; height: number }

const GAP = 14
const EDGE = 12
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, Math.max(min, max)))

/** يقص الهدف على حدود الشاشة مع هامش حوله */
export function spotlight(r: Box, vw: number, vh: number, pad = 6): Box {
  const top  = Math.max(4, r.top - pad),  bottom = Math.min(vh - 4, r.top + r.height + pad)
  const left = Math.max(4, r.left - pad), right  = Math.min(vw - 4, r.left + r.width + pad)
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }
}

/** مكان البطاقة: تحت الهدف، ثم فوقه، ثم بجانبه. وإذا لم يتسع شيء تبقى أسفل الشاشة. */
export function placeCard(hole: Box, card: { width: number; height: number }, vw: number, vh: number) {
  const x = clamp(hole.left + hole.width / 2 - card.width / 2, EDGE, vw - card.width - EDGE)
  const y = clamp(hole.top + 24, EDGE, vh - card.height - EDGE)
  const below = hole.top + hole.height + GAP
  const above = hole.top - GAP - card.height
  const before = hole.left - GAP - card.width
  const after = hole.left + hole.width + GAP
  if (below + card.height <= vh - EDGE) return { top: below, left: x }
  if (above >= EDGE) return { top: above, left: x }
  if (before >= EDGE) return { top: y, left: before }
  if (after + card.width <= vw - EDGE) return { top: y, left: after }
  return { top: vh - card.height - EDGE, left: x }
}
