import { useEffect, useRef } from 'react'

// Dark interactive neural flow canvas where English and Bangla letters replace neural nodes.
// Slow ambient flow with gentle pointer attraction; clicking anywhere bursts and scatters nearby letter-neurons.
// Shown behind the empty new-conversation state and fades out cleanly once a chat begins.

const BANGLA_CHARS = [
  'অ', 'আ', 'ই', 'উ', 'এ', 'ও',
  'ক', 'খ', 'গ', 'চ', 'জ', 'ত',
  'দ', 'ধ', 'ন', 'প', 'ব', 'ভ',
  'ম', 'য', 'র', 'ল', 'শ', 'স', 'হ',
]

const ENGLISH_CHARS = [
  'A', 'B', 'C', 'D', 'E', 'G', 'H',
  'K', 'L', 'M', 'N', 'O', 'P', 'R',
  'S', 'T', 'U', 'V', 'W', 'Y',
]

function makeNodes(w, h) {
  const count = Math.max(40, Math.min(86, Math.round((w * h) / 13500)))
  const nodes = []
  for (let i = 0; i < count; i++) {
    const isBn = i % 2 === 0
    const pool = isBn ? BANGLA_CHARS : ENGLISH_CHARS
    const z = 0.58 + Math.random() * 0.42
    nodes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.08,
      vy: (Math.random() - 0.5) * 0.08,
      char: pool[(i * 7 + Math.floor(Math.random() * pool.length)) % pool.length],
      isBn,
      z,
      // Smaller, refined glyph sizing
      size: isBn ? Math.round(9.5 + z * 4.5) : Math.round(8.5 + z * 4),
      phase: Math.random() * Math.PI * 2,
      energy: 0,
      scatter: 0,
    })
  }
  return nodes
}

export default function NeuralLetters({ active }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let dpr = 1
    let nodes = []
    const bursts = []

    const pointer = {
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      inside: false,
      strength: 0,
      burstCooldown: 0,
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = Math.max(1, rect.width)
      h = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      nodes = makeNodes(w, h)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const onMove = e => {
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const inside = x >= -24 && x <= rect.width + 24 && y >= -24 && y <= rect.height + 24
      if (inside) {
        if (!pointer.inside) {
          pointer.x = x
          pointer.y = y
        }
        pointer.tx = x
        pointer.ty = y
        pointer.inside = true
      } else {
        pointer.inside = false
      }
    }

    const onBurst = e => {
      if (reduce) return
      const rect = canvas.getBoundingClientRect()
      const bx = e.clientX - rect.left
      const by = e.clientY - rect.top
      if (bx < 0 || bx > rect.width || by < 0 || by > rect.height) return

      // Pause magnetic pull briefly so scattered letters visibly fly outward before drifting back
      pointer.burstCooldown = 0.65
      bursts.push({ x: bx, y: by, age: 0 })
      if (bursts.length > 6) bursts.shift()

      const blastR = Math.min(340, Math.max(220, w * 0.32))
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        const dx = n.x - bx
        const dy = n.y - by
        const dist = Math.hypot(dx, dy)
        if (dist < blastR) {
          const falloff = 1 - dist / blastR
          const angle = dist > 1 ? Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.45 : Math.random() * Math.PI * 2
          const impulse = (2.4 + 6.4 * falloff * falloff) * (0.75 + 0.45 * n.z)
          n.vx += Math.cos(angle) * impulse
          n.vy += Math.sin(angle) * impulse
          n.energy = Math.min(1, Math.max(n.energy, 0.35 + falloff * 0.65))
          n.scatter = Math.max(n.scatter, 0.45 + falloff * 0.55)
        } else {
          // Subtle ripple nudge on farther neurons so the whole field feels the click
          const angle = Math.atan2(dy, dx)
          const gentle = 0.35 * n.z
          n.vx += Math.cos(angle) * gentle
          n.vy += Math.sin(angle) * gentle
        }
      }
    }

    const onLeave = () => {
      pointer.inside = false
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onBurst, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)

    const start = performance.now()
    let prevNow = start
    let raf = 0
    let disposed = false

    const render = now => {
      if (disposed) return
      const dt = Math.min(0.05, Math.max(0.004, (now - prevNow) / 1000))
      prevNow = now
      const t = (now - start) / 1000

      // Smooth pointer tracking and post-burst cooldown decay
      pointer.x += (pointer.tx - pointer.x) * 0.11
      pointer.y += (pointer.ty - pointer.y) * 0.11
      pointer.strength += ((pointer.inside ? 1 : 0) - pointer.strength) * 0.05
      if (pointer.burstCooldown > 0) pointer.burstCooldown = Math.max(0, pointer.burstCooldown - dt)
      const pullFactor = pointer.burstCooldown > 0 ? Math.max(0, 1 - pointer.burstCooldown / 0.65) * 0.25 : 1

      // Slightly darker moody backdrop (#06080C) with a soft dark edge vignette
      ctx.fillStyle = '#06080C'
      ctx.fillRect(0, 0, w, h)

      const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.78)
      vig.addColorStop(0, 'rgba(13, 18, 25, 0.35)')
      vig.addColorStop(1, 'rgba(3, 4, 6, 0.75)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, w, h)

      // Very faint, restrained presence under pointer (kept deliberately low light)
      if (pointer.strength > 0.02) {
        const glowR = Math.min(210, Math.max(145, w * 0.19))
        const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, glowR)
        glow.addColorStop(0, `rgba(182, 243, 106, ${(0.038 * pointer.strength).toFixed(4)})`)
        glow.addColorStop(0.5, `rgba(45, 212, 191, ${(0.015 * pointer.strength).toFixed(4)})`)
        glow.addColorStop(1, 'rgba(6, 8, 12, 0)')
        ctx.fillStyle = glow
        ctx.fillRect(pointer.x - glowR, pointer.y - glowR, glowR * 2, glowR * 2)
      }

      // Subtle expanding synaptic pulse rings on click bursts
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]
        b.age += dt
        const duration = 0.7
        if (b.age >= duration) {
          bursts.splice(i, 1)
          continue
        }
        const p = b.age / duration
        const ease = 1 - Math.pow(1 - p, 3)
        const radius = 14 + ease * 200
        const alpha = (1 - p) * (1 - p) * 0.16
        ctx.strokeStyle = `rgba(182, 243, 106, ${alpha.toFixed(3)})`
        ctx.lineWidth = 1.1
        ctx.beginPath()
        ctx.arc(b.x, b.y, radius, 0, Math.PI * 2)
        ctx.stroke()
      }

      const attractR = Math.min(250, Math.max(170, w * 0.23))
      const linkDist = w < 640 ? 118 : 152
      const linkDistSq = linkDist * linkDist
      const orbitR = 38
      const minSep = 23
      const minSepSq = minSep * minSep
      const pad = 32

      // Step 1: update slow neural flow + gentle pointer attraction + scatter decay
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        if (!reduce) {
          if (n.scatter > 0) n.scatter = Math.max(0, n.scatter - dt * 1.15)

          // Slow, calm curl-like ambient neural flow
          const flowAngle =
            Math.sin(n.x * 0.0022 + t * 0.14 + n.phase * 0.15) * 1.55 +
            Math.cos(n.y * 0.0024 - t * 0.11) * 1.35
          const flowSpeed = 0.0105 * n.z
          n.vx += Math.cos(flowAngle) * flowSpeed
          n.vy += Math.sin(flowAngle) * flowSpeed

          let targetEnergy = 0
          if (pointer.strength > 0.01) {
            const dx = pointer.x - n.x
            const dy = pointer.y - n.y
            const dist = Math.hypot(dx, dy)
            if (dist < attractR && dist > 0.001) {
              const prox = 1 - dist / attractR
              targetEnergy = prox * pointer.strength
              if (pullFactor > 0.01 && n.scatter < 0.35) {
                const nx = dx / dist
                const ny = dy / dist
                if (dist > orbitR) {
                  // Slow, smooth magnetic attraction toward pointer
                  const pull = (0.02 + 0.072 * prox * prox) * pointer.strength * pullFactor * n.z
                  n.vx += nx * pull
                  n.vy += ny * pull
                } else {
                  const push = ((orbitR - dist) / orbitR) * 0.07 * pointer.strength * pullFactor
                  n.vx -= nx * push
                  n.vy -= ny * push
                }
                const swirl = 0.01 * prox * pointer.strength * pullFactor
                n.vx += -ny * swirl
                n.vy += nx * swirl
              }
            }
          }

          // Soft personal-space repulsion so letters stay crisp and never collide
          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j]
            const sx = m.x - n.x
            const sy = m.y - n.y
            const sSq = sx * sx + sy * sy
            if (sSq < minSepSq && sSq > 0.001) {
              const sd = Math.sqrt(sSq)
              const rep = ((minSep - sd) / minSep) * 0.075
              const rx = (sx / sd) * rep
              const ry = (sy / sd) * rep
              n.vx -= rx
              n.vy -= ry
              m.vx += rx
              m.vy += ry
            }
          }

          n.energy += (Math.max(targetEnergy, n.scatter * 0.85) - n.energy) * 0.075

          // Smooth damping: let bursts glide out cleanly before settling into slow calm drift
          const drag = n.scatter > 0.05 ? 0.945 : 0.925
          n.vx *= drag
          n.vy *= drag

          const speed = Math.hypot(n.vx, n.vy)
          const maxSpeed = n.scatter > 0.05 ? 8.5 : 1.15
          if (speed > maxSpeed) {
            n.vx = (n.vx / speed) * maxSpeed
            n.vy = (n.vy / speed) * maxSpeed
          }

          n.x += n.vx
          n.y += n.vy

          if (n.x < -pad) n.x = w + pad
          else if (n.x > w + pad) n.x = -pad
          if (n.y < -pad) n.y = h + pad
          else if (n.y > h + pad) n.y = -pad
        }
      }

      // Step 2: draw neural synaptic connections and slow flow impulses
      ctx.lineWidth = 0.75
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dSq = dx * dx + dy * dy
          if (dSq > linkDistSq) continue

          const dist = Math.sqrt(dSq)
          const fade = 1 - dist / linkDist
          const pairEnergy = Math.max(a.energy, b.energy)
          const crossScript = a.isBn !== b.isBn

          const alpha = fade * (0.09 + pairEnergy * (crossScript ? 0.2 : 0.13))
          if (alpha < 0.008) continue

          if (pairEnergy > 0.08 && crossScript) {
            ctx.strokeStyle = `rgba(182, 243, 106, ${alpha.toFixed(3)})`
          } else if (pairEnergy > 0.08) {
            ctx.strokeStyle = `rgba(110, 198, 178, ${(alpha * 0.88).toFixed(3)})`
          } else {
            ctx.strokeStyle = `rgba(118, 130, 150, ${alpha.toFixed(3)})`
          }

          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()

          // Slow travelling neural signal dot along selected active filaments
          if (!reduce && (i + j) % 5 === 0 && fade > 0.26) {
            const progress = (t * 0.2 + (i * 0.37 + j * 0.19)) % 1
            const px = a.x + dx * progress
            const py = a.y + dy * progress
            const pulseAlpha = fade * (0.11 + pairEnergy * 0.26)
            ctx.fillStyle = crossScript
              ? `rgba(182, 243, 106, ${pulseAlpha.toFixed(3)})`
              : `rgba(148, 186, 182, ${pulseAlpha.toFixed(3)})`
            ctx.beginPath()
            ctx.arc(px, py, 1.0 + pairEnergy * 0.6, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      // Step 3: subtle magnetic tethers from pointer to attracted letters
      if (pointer.strength > 0.04 && pullFactor > 0.2) {
        const tetherR = attractR * 0.7
        ctx.lineWidth = 0.65
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i]
          const dx = pointer.x - n.x
          const dy = pointer.y - n.y
          const dist = Math.hypot(dx, dy)
          if (dist < tetherR && dist > 16) {
            const fade = 1 - dist / tetherR
            const alpha = fade * 0.12 * pointer.strength * pullFactor
            ctx.strokeStyle = n.isBn
              ? `rgba(182, 243, 106, ${alpha.toFixed(3)})`
              : `rgba(130, 190, 185, ${(alpha * 0.85).toFixed(3)})`
            ctx.beginPath()
            ctx.moveTo(n.x, n.y)
            ctx.lineTo(pointer.x, pointer.y)
            ctx.stroke()
          }
        }
      }

      // Step 4: draw smaller Bangla & English letters as the neural nodes
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        const breathe = reduce ? 0 : Math.sin(t * 0.6 + n.phase) * 0.025
        const e = n.energy
        const baseAlpha = 0.15 + n.z * 0.09 + breathe
        const alpha = Math.min(0.72, baseAlpha + e * 0.44)

        ctx.fillStyle = 'rgba(6, 8, 12, 0.72)'
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.size * 0.56, 0, Math.PI * 2)
        ctx.fill()

        ctx.font = n.isBn
          ? `500 ${n.size}px "Noto Sans Bengali", "Nirmala UI", "Inter", sans-serif`
          : `500 ${n.size}px "Space Grotesk", "Inter", sans-serif`

        if (n.isBn) {
          const r = Math.round(126 + (182 - 126) * e)
          const g = Math.round(156 + (243 - 156) * e)
          const b = Math.round(134 + (106 - 134) * e)
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`
        } else {
          const r = Math.round(128 + (214 - 128) * e)
          const g = Math.round(138 + (224 - 138) * e)
          const b = Math.round(158 + (238 - 158) * e)
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`
        }

        if (e > 0.18) {
          ctx.shadowColor = n.isBn ? 'rgba(182, 243, 106, 0.25)' : 'rgba(180, 210, 230, 0.18)'
          ctx.shadowBlur = 4.5 * e
        } else {
          ctx.shadowBlur = 0
        }

        ctx.fillText(n.char, n.x, n.y)
      }
      ctx.shadowBlur = 0

      if (!reduce && !document.hidden) {
        raf = requestAnimationFrame(render)
      }
    }

    const play = () => {
      cancelAnimationFrame(raf)
      prevNow = performance.now()
      raf = requestAnimationFrame(render)
    }

    const onVis = () => {
      if (!document.hidden) play()
    }
    document.addEventListener('visibilitychange', onVis)
    play()

    if (reduce && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) render(performance.now())
      })
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onBurst)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [active])

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden transition-opacity duration-500 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  )
}
