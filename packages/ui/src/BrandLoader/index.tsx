import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@heliannuuthus/ui'
import { PRODUCT_BRAND_COLORS } from '../BrandColors'
import {
  CYCLE_SPEED,
  INITIAL_CONTOURS,
  computeLiquidContour,
  type BrandLoaderBrand,
} from './contours'
import styles from './index.module.scss'

export type { BrandLoaderBrand } from './contours'
export type BrandLoaderSize = 'xs' | 'sm' | 'md' | 'lg' | number

export interface BrandLoaderProps {
  /** 系统品牌标识：决定凝结轮廓形态、中心符号与默认品牌色 */
  brand: BrandLoaderBrand
  /** 图标尺寸：xs (32px)、sm (48px)、md (60px)、lg (72px) 或自定义像素值 */
  size?: BrandLoaderSize
  /** 下方状态提示文案（可选） */
  label?: string
  /** 辅助说明文案（可选） */
  description?: string
  /** 无障碍提示文案（当未提供 label 时供读屏使用） */
  ariaLabel?: string
  /** 是否显示中心极简品牌印记，默认 true */
  showEmblem?: boolean
  /** 覆盖该系统的默认品牌色 */
  color?: string
  className?: string
}

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg', number> = {
  xs: 32,
  sm: 48,
  md: 60,
  lg: 72,
}

export const BRAND_LOADER_COLORS: Record<BrandLoaderBrand, string> = {
  aegis: '#002fa7',
  ...PRODUCT_BRAND_COLORS,
}

const DEFAULT_ARIA_LABELS: Record<BrandLoaderBrand, string> = {
  aegis: '正在验证身份',
  atlas: '正在加载 Atlas 工作台',
  hermes: '正在加载 Hermes 工作台',
  chaos: '正在加载 Chaos 工作台',
  zwei: '正在加载 Zwei 工作台',
}

const EMBLEM_ORIGINS: Record<BrandLoaderBrand, string> = {
  aegis: '128px 116px',
  atlas: '128px 128px',
  hermes: '128px 128px',
  chaos: '128px 128px',
  zwei: '128px 128px',
}

function renderBrandEmblem(brand: BrandLoaderBrand): ReactNode {
  switch (brand) {
    case 'aegis':
      return (
        <>
          <path d="M128 86a26 26 0 1 1-18.5 7.6" />
          <path d="M128 138v26" />
          <circle cx="128" cy="112" r="4.8" fill="currentColor" stroke="none" />
        </>
      )
    case 'atlas':
      return (
        <>
          <path d="M128 86 Q135 121 170 128 Q135 135 128 170 Q121 135 86 128 Q121 121 128 86 Z" />
          <circle cx="128" cy="128" r="5" fill="currentColor" stroke="none" />
        </>
      )
    case 'hermes':
      return (
        <>
          <path d="M96 109 H160 L144 123" />
          <path d="M96 135 H148 L134 147" />
          <circle cx="160" cy="135" r="4.8" fill="currentColor" stroke="none" />
        </>
      )
    case 'chaos':
      return (
        <>
          <path d="M103.3 94.0 A42 42 0 0 1 152.7 94.0" />
          <path d="M169.8 123.6 A42 42 0 0 1 145.1 166.4" />
          <path d="M110.9 166.4 A42 42 0 0 1 86.2 123.6" />
          <circle cx="128" cy="128" r="14" fill="currentColor" stroke="none" />
        </>
      )
    case 'zwei':
      return (
        <>
          <path d="M98 99 H158 L98 157 H158" />
          <circle cx="98" cy="99" r="5.2" fill="currentColor" stroke="none" />
          <circle cx="158" cy="157" r="5.2" fill="currentColor" stroke="none" />
        </>
      )
  }
}

/**
 * Helios 全系统统一双丝折光液态凝结 Loading 动效族：
 * 5 个系统共享完全一致的 96 点液态毛细波物理引擎、双丝回声滞后与中心 smoothstep 凝结手感，
 * 液化时完全同源，凝结时各自成型为专属几何轮廓与极简印记：
 * - `aegis`：盾牌 + 锁芯（#002fa7，与 Pallas 登录页 1:1 连续）
 * - `atlas`：柔角六边形 + 四芒星图罗盘（#1677ff）
 * - `hermes`：流线柔角菱形 + 双翼飞羽（#b94e20）
 * - `chaos`：正圆奇点场 + 内三断弧与奇点核（#545d6b）
 * - `zwei`：温润超椭圆器皿 + 极简 Z 徽标（#b83f37）
 */
export function BrandLoader({
  brand,
  size = 'md',
  label,
  description,
  ariaLabel,
  showEmblem = true,
  color,
  className,
}: BrandLoaderProps) {
  const mainRef = useRef<SVGPathElement | null>(null)
  const echoRef = useRef<SVGPathElement | null>(null)
  const emblemRef = useRef<SVGGElement | null>(null)

  const pixelSize = typeof size === 'number' ? size : SIZE_MAP[size]
  const resolvedColor = color ?? BRAND_LOADER_COLORS[brand]
  const resolvedAriaLabel = ariaLabel ?? DEFAULT_ARIA_LABELS[brand]
  const initialContour = INITIAL_CONTOURS[brand]

  useEffect(() => {
    const applyStaticContour = () => {
      mainRef.current?.setAttribute('d', initialContour.primary)
      echoRef.current?.setAttribute('d', initialContour.echo)
      if (emblemRef.current) {
        emblemRef.current.style.opacity = '1'
        emblemRef.current.style.transform = 'scale(1)'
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

      const primary = computeLiquidContour(brand, tAccum, 0, 1)
      const echo = computeLiquidContour(brand, tAccum, 0.38, 1.07)

      mainRef.current?.setAttribute('d', primary.d)
      echoRef.current?.setAttribute('d', echo.d)

      if (emblemRef.current) {
        const solidFactor = Math.max(0, 1 - primary.melt * 1.45)
        const emblemOpacity = solidFactor * solidFactor * (3 - 2 * solidFactor)
        const emblemScale = 0.86 + emblemOpacity * 0.14
        emblemRef.current.style.opacity = emblemOpacity.toFixed(3)
        emblemRef.current.style.transform = `scale(${emblemScale.toFixed(3)})`
      }

      rafId = requestAnimationFrame(tick)
    }

    const syncMotionState = () => {
      if (mediaQuery?.matches) {
        stopLoop()
        applyStaticContour()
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
  }, [brand, initialContour, showEmblem])

  const customStyle = { '--brand-loader-color': resolvedColor } as CSSProperties

  return (
    <div
      className={cn(styles.root, className)}
      style={customStyle}
      role="status"
      aria-live="polite"
      data-brand={brand}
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
          d={initialContour.echo}
          stroke="currentColor"
          strokeOpacity={0.26}
          strokeWidth={4.2}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          ref={mainRef}
          d={initialContour.primary}
          fill="currentColor"
          fillOpacity={0.045}
          stroke="currentColor"
          strokeWidth={6.8}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {showEmblem ? (
          <g
            ref={emblemRef}
            className={styles.emblem}
            style={{ transformOrigin: EMBLEM_ORIGINS[brand] }}
            stroke="currentColor"
            strokeWidth={7.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {renderBrandEmblem(brand)}
          </g>
        ) : null}
      </svg>

      {label ? (
        <p className={styles.label}>{label}</p>
      ) : (
        <span className={styles.srOnly}>{resolvedAriaLabel}</span>
      )}
      {description ? <p className={styles.description}>{description}</p> : null}
    </div>
  )
}
