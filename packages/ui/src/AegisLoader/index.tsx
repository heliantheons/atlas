import { useEffect, useRef, type CSSProperties } from 'react'
import { cn } from '@heliannuuthus/ui'
import styles from './index.module.scss'

export type AegisLoaderSize = 'xs' | 'sm' | 'md' | 'lg' | number

export interface AegisLoaderProps {
  /** 图标尺寸：xs (32px)、sm (48px)、md (60px)、lg (72px) 或自定义像素值 */
  size?: AegisLoaderSize
  /** 下方状态提示文案（可选） */
  label?: string
  /** 辅助说明文案（可选） */
  description?: string
  /** 无障碍提示文案（当未提供 label 时供读屏使用） */
  ariaLabel?: string
  /** 是否显示中央锁芯，默认 true */
  showKeyhole?: boolean
  /** 覆盖默认 Aegis 克莱因蓝 (#002fa7) */
  color?: string
  className?: string
}

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg', number> = {
  xs: 32,
  sm: 48,
  md: 60,
  lg: 72,
}

const POINT_COUNT = 96
const CYCLE_SPEED = 2.1

interface PerimeterPoint {
  x: number
  y: number
  theta: number
}

function cubic(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const m = 1 - t
  return m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3
}

/** 预采样 96 个等弧长 Aegis 盾牌轮廓点，纯矢量零滤镜渲染 */
const SHIELD_POINTS: PerimeterPoint[] = (() => {
  const dense: Array<[number, number]> = []

  const addLine = (x0: number, y0: number, x1: number, y1: number, steps: number) => {
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      dense.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t])
    }
  }

  const addCubic = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    steps: number
  ) => {
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      dense.push([cubic(x0, x1, x2, x3, t), cubic(y0, y1, y2, y3, t)])
    }
  }

  addLine(128, 32, 198, 57, 40)
  addLine(198, 57, 198, 112, 36)
  addCubic(198, 112, 198, 160, 170, 199, 128, 224, 60)
  addCubic(128, 224, 86, 199, 58, 160, 58, 112, 60)
  addLine(58, 112, 58, 57, 36)
  addLine(58, 57, 128, 32, 40)

  const cum: number[] = [0]
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1]!
    const b = dense[i % dense.length]!
    cum.push(cum[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const totalLen = cum[cum.length - 1] ?? 1

  const sampled: PerimeterPoint[] = []
  for (let k = 0; k < POINT_COUNT; k++) {
    const target = (k / POINT_COUNT) * totalLen
    let idx = 0
    while (idx < dense.length - 1 && (cum[idx + 1] ?? 0) < target) {
      idx++
    }
    const segLen = (cum[idx + 1] ?? 0) - (cum[idx] ?? 0) || 1
    const frac = (target - (cum[idx] ?? 0)) / segLen
    const a = dense[idx]!
    const b = dense[(idx + 1) % dense.length]!
    sampled.push({
      x: a[0] + (b[0] - a[0]) * frac,
      y: a[1] + (b[1] - a[1]) * frac,
      theta: -Math.PI / 2 + (k / POINT_COUNT) * Math.PI * 2,
    })
  }

  return sampled
})()

function pointsToSmoothPath(pts: Array<[number, number]>): string {
  const len = pts.length
  const mid = (i: number): [number, number] => {
    const a = pts[i % len]!
    const b = pts[(i + 1) % len]!
    return [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5]
  }

  const start = mid(len - 1)
  let d = `M ${start[0].toFixed(2)} ${start[1].toFixed(2)}`
  for (let i = 0; i < len; i++) {
    const p = pts[i]!
    const m = mid(i)
    d += ` Q ${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`
  }
  return `${d} Z`
}

function computeContour(t: number, phaseOffset = 0, radiusScale = 1): { d: string; melt: number } {
  const wave = 0.5 - 0.5 * Math.cos(t - phaseOffset)
  const melt = Math.pow(wave, 1.05)

  const cx = 128
  const cy = 128
  const baseR = 64 * radiusScale

  const pts = new Array<[number, number]>(POINT_COUNT)
  for (let i = 0; i < POINT_COUNT; i++) {
    const sp = SHIELD_POINTS[i]!
    const th = sp.theta

    const cap =
      Math.sin(2 * th + t - phaseOffset) * 8.5 +
      Math.cos(3 * th - t * 1.5 + phaseOffset * 0.7) * 5.2 +
      Math.sin(4 * th + t * 2) * 2.4

    const r = baseR + cap
    const lx = cx + Math.cos(th) * r
    const ly = cy + Math.sin(th) * r

    const sx = cx + (sp.x - cx) * radiusScale
    const sy = cy + (sp.y - cy) * radiusScale

    pts[i] = [sx + (lx - sx) * melt, sy + (ly - sy) * melt]
  }

  return { d: pointsToSmoothPath(pts), melt }
}

const INITIAL_PRIMARY_D = computeContour(0, 0, 1).d
const INITIAL_ECHO_D = computeContour(0, 0.38, 1.07).d

/**
 * Aegis 品牌双丝折光液态盾 Loading 动效（与 Pallas 登录页保持一致的连续视觉过渡）。
 */
export function AegisLoader({
  size = 'md',
  label,
  description,
  ariaLabel = '正在验证身份',
  showKeyhole = true,
  color,
  className,
}: AegisLoaderProps) {
  const mainRef = useRef<SVGPathElement | null>(null)
  const echoRef = useRef<SVGPathElement | null>(null)
  const keyRef = useRef<SVGGElement | null>(null)

  const pixelSize = typeof size === 'number' ? size : SIZE_MAP[size]

  useEffect(() => {
    const applyStaticShield = () => {
      mainRef.current?.setAttribute('d', INITIAL_PRIMARY_D)
      echoRef.current?.setAttribute('d', INITIAL_ECHO_D)
      if (keyRef.current) {
        keyRef.current.style.opacity = '1'
        keyRef.current.style.transform = 'scale(1)'
      }
    }

    const mediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null

    let rafId: number | null = null
    let tAccum = 0
    let lastTs = 0

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
      lastTs = 0
    }

    const tick = (ts: number) => {
      if (!lastTs) lastTs = ts
      const dt = Math.min((ts - lastTs) / 1000, 0.05)
      lastTs = ts
      tAccum += dt * CYCLE_SPEED

      const primary = computeContour(tAccum, 0, 1)
      const echo = computeContour(tAccum, 0.38, 1.07)

      mainRef.current?.setAttribute('d', primary.d)
      echoRef.current?.setAttribute('d', echo.d)

      if (keyRef.current) {
        const solidFactor = Math.max(0, 1 - primary.melt * 1.45)
        const keyOpacity = solidFactor * solidFactor * (3 - 2 * solidFactor)
        const keyScale = 0.86 + keyOpacity * 0.14
        keyRef.current.style.opacity = keyOpacity.toFixed(3)
        keyRef.current.style.transform = `scale(${keyScale.toFixed(3)})`
      }

      rafId = requestAnimationFrame(tick)
    }

    const syncMotionState = () => {
      if (mediaQuery?.matches) {
        stopLoop()
        applyStaticShield()
        return
      }
      if (document.hidden) {
        stopLoop()
        return
      }
      if (rafId === null) {
        lastTs = 0
        rafId = requestAnimationFrame(tick)
      }
    }

    syncMotionState()
    mediaQuery?.addEventListener('change', syncMotionState)
    document.addEventListener('visibilitychange', syncMotionState)

    return () => {
      stopLoop()
      mediaQuery?.removeEventListener('change', syncMotionState)
      document.removeEventListener('visibilitychange', syncMotionState)
    }
  }, [showKeyhole])

  const customStyle = color ? ({ '--aegis-loader-color': color } as CSSProperties) : undefined

  return (
    <div
      className={cn(styles.root, className)}
      style={customStyle}
      role="status"
      aria-live="polite"
    >
      <svg
        className={styles.svg}
        width={pixelSize}
        height={pixelSize}
        viewBox="0 0 256 256"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          ref={echoRef}
          d={INITIAL_ECHO_D}
          stroke="currentColor"
          strokeOpacity={0.26}
          strokeWidth={4.2}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          ref={mainRef}
          d={INITIAL_PRIMARY_D}
          fill="currentColor"
          fillOpacity={0.045}
          stroke="currentColor"
          strokeWidth={6.8}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {showKeyhole ? (
          <g
            ref={keyRef}
            className={styles.keyhole}
            stroke="currentColor"
            strokeWidth={7.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M128 86a26 26 0 1 1-18.5 7.6" />
            <path d="M128 138v26" />
            <circle cx="128" cy="112" r="4.8" fill="currentColor" stroke="none" />
          </g>
        ) : null}
      </svg>

      {label ? (
        <p className={styles.label}>{label}</p>
      ) : (
        <span className={styles.srOnly}>{ariaLabel}</span>
      )}
      {description ? <p className={styles.description}>{description}</p> : null}
    </div>
  )
}
