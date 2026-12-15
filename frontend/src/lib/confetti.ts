import { cssColor } from './cssColor'
import { reducedMotion } from './motion'

const COUNT = 130
const LIFE  = 2600

/** قصاصات بلون الدور تنطلق من عنصر ثم تختفي. ترجع دالة إيقاف. */
export function confetti(from: Element): () => void {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx || reducedMotion()) return () => {}

  const colors = ['--role-accent', '--role-hi', '--role-hover', '--mark-good'].map(cssColor).concat('#f2b84b')
  const { innerWidth: w, innerHeight: h } = window
  const dpr = Math.min(window.devicePixelRatio, 2)
  canvas.width = w * dpr; canvas.height = h * dpr
  canvas.className = 'confetti no-print'
  canvas.setAttribute('aria-hidden', 'true')
  ctx.scale(dpr, dpr)
  document.body.append(canvas)

  const r = from.getBoundingClientRect()
  const pieces = Array.from({ length: COUNT }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.random() - .5) * 2.5
    const speed = 260 + Math.random() * 520
    return {
      x: r.left + r.width / 2, y: r.top + r.height / 2,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 5, turn: Math.random() * 6, spin: (Math.random() - .5) * 12,
      color: colors[i % colors.length], round: i % 4 === 0,
    }
  })

  let frame = 0
  let start = 0
  let last = 0
  const stop = () => { cancelAnimationFrame(frame); canvas.remove() }
  const draw = (now: number) => {
    start ||= now
    const dt = Math.min((now - (last || now)) / 1000, .05)
    const age = now - start
    last = now
    if (age > LIFE) return stop()
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = Math.min(1, (LIFE - age) / 700)
    for (const p of pieces) {
      p.vx *= 1 - 1.6 * dt
      p.vy = p.vy * (1 - 1.2 * dt) + 620 * dt
      p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.spin * dt
      ctx.save()
      ctx.translate(p.x, p.y); ctx.rotate(p.turn); ctx.scale(1, Math.cos(p.turn * 1.7))   // تتقلّب كالورق
      ctx.fillStyle = p.color
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, 7); ctx.fill() }
      else ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size / 1.5)
      ctx.restore()
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return stop
}
