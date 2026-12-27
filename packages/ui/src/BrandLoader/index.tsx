import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@heliannuuthus/ui'
import { AegisLoader } from '../AegisLoader'
import { PRODUCT_BRAND_COLORS, type AtlasProduct } from '../BrandColors'
import styles from './index.module.scss'

export type BrandLoaderBrand = 'aegis' | AtlasProduct
export type BrandLoaderSize = 'xs' | 'sm' | 'md' | 'lg' | number

export interface BrandLoaderProps {
  /** 系统品牌标识：决定几何徽标形态与默认品牌色 */
  brand: BrandLoaderBrand
  /** 图标尺寸：xs (32px)、sm (48px)、md (60px)、lg (72px) 或自定义像素值 */
  size?: BrandLoaderSize
  /** 下方状态提示文案（可选） */
  label?: string
  /** 辅助说明文案（可选） */
  description?: string
  /** 无障碍提示文案（当未提供 label 时供读屏使用） */
  ariaLabel?: string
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

function renderAtlasMark(): ReactNode {
  return (
    <>
      <circle
        className={styles.atlasEcho}
        cx="128"
        cy="128"
        r="88"
        stroke="currentColor"
        strokeOpacity={0.24}
        strokeWidth={4.2}
      />
      <g className={styles.atlasGlobe}>
        <circle
          cx="128"
          cy="128"
          r="76"
          fill="currentColor"
          fillOpacity={0.045}
          stroke="currentColor"
          strokeWidth={6.8}
        />
        <path
          d="M 52 128 H 204"
          stroke="currentColor"
          strokeOpacity={0.34}
          strokeWidth={4.4}
          strokeLinecap="round"
        />
        <path
          d="M 62.2 90 Q 128 104 193.8 90"
          stroke="currentColor"
          strokeOpacity={0.24}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d="M 62.2 166 Q 128 152 193.8 166"
          stroke="currentColor"
          strokeOpacity={0.24}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <circle
          className={styles.atlasMeridianPrimary}
          cx="128"
          cy="128"
          r="76"
          stroke="currentColor"
          strokeWidth={5.4}
        />
        <circle
          className={styles.atlasMeridianSecondary}
          cx="128"
          cy="128"
          r="76"
          stroke="currentColor"
          strokeWidth={5.4}
        />
      </g>
      <g className={styles.atlasOrbit}>
        <ellipse
          cx="128"
          cy="128"
          rx="102"
          ry="30"
          stroke="currentColor"
          strokeOpacity={0.46}
          strokeWidth={4.6}
        />
        <circle className={styles.atlasBeaconWest} cx="26" cy="128" r="7.5" fill="currentColor" />
        <circle className={styles.atlasBeaconEast} cx="230" cy="128" r="7.5" fill="currentColor" />
      </g>
    </>
  )
}

function renderHermesMark(): ReactNode {
  return (
    <>
      <g
        className={styles.hermesEcho}
        stroke="currentColor"
        strokeOpacity={0.24}
        strokeWidth={4.2}
        strokeLinecap="round"
      >
        <path d="M 72.6 57.1 A 90 90 0 0 1 183.4 57.1" />
        <path d="M 183.4 198.9 A 90 90 0 0 1 72.6 198.9" />
      </g>
      <g
        className={styles.hermesOrbit}
        stroke="currentColor"
        strokeWidth={6.8}
        strokeLinecap="round"
      >
        <path d="M 60.3 93.5 A 76 76 0 0 1 195.7 93.5" />
        <path d="M 195.7 162.5 A 76 76 0 0 1 60.3 162.5" />
        <circle cx="195.7" cy="93.5" r="7.6" fill="currentColor" stroke="none" />
        <circle cx="60.3" cy="162.5" r="7.6" fill="currentColor" stroke="none" />
      </g>
      <g className={styles.hermesCrest}>
        <circle cx="128" cy="128" r="52" fill="currentColor" fillOpacity={0.045} />
        <g stroke="currentColor" strokeWidth={6.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 114 94 L 128 83 L 142 94" />
          <path d="M 94 114 H 164 L 146 128 H 104" />
          <path d="M 88 138 H 158 L 140 152 H 98" />
        </g>
      </g>
    </>
  )
}

function renderChaosMark(): ReactNode {
  return (
    <>
      <circle
        className={styles.chaosEcho}
        cx="128"
        cy="128"
        r="98"
        stroke="currentColor"
        strokeOpacity={0.2}
        strokeWidth={3.8}
        strokeDasharray="10 14"
        strokeLinecap="round"
      />
      <g
        className={styles.chaosOuter}
        stroke="currentColor"
        strokeWidth={6.8}
        strokeLinecap="round"
      >
        <path d="M 152.6 47.7 A 84 84 0 0 1 208.3 103.4" />
        <path d="M 208.3 152.6 A 84 84 0 0 1 152.6 208.3" />
        <path d="M 103.4 208.3 A 84 84 0 0 1 47.7 152.6" />
        <path d="M 47.7 103.4 A 84 84 0 0 1 103.4 47.7" />
        <circle cx="44" cy="128" r="6.2" fill="currentColor" stroke="none" />
        <circle cx="212" cy="128" r="6.2" fill="currentColor" stroke="none" />
      </g>
      <g
        className={styles.chaosInner}
        stroke="currentColor"
        strokeOpacity={0.82}
        strokeWidth={6.2}
        strokeLinecap="round"
      >
        <path d="M 94.8 85.4 A 54 54 0 0 1 161.2 85.4" />
        <path d="M 181.5 120.5 A 54 54 0 0 1 148.2 178.1" />
        <path d="M 107.8 178.1 A 54 54 0 0 1 74.5 120.5" />
      </g>
      <g className={styles.chaosCore}>
        <circle cx="128" cy="128" r="34" fill="currentColor" fillOpacity={0.075} />
        <circle cx="128" cy="128" r="20" fill="currentColor" />
      </g>
    </>
  )
}

function renderZweiMark(): ReactNode {
  return (
    <>
      <circle
        className={styles.zweiEcho}
        cx="128"
        cy="128"
        r="92"
        stroke="currentColor"
        strokeOpacity={0.22}
        strokeWidth={4.2}
      />
      <circle cx="128" cy="128" r="80" fill="currentColor" fillOpacity={0.045} />
      <g className={styles.zweiRim} stroke="currentColor" strokeWidth={6.8} strokeLinecap="round">
        <path d="M 52.4 102.0 A 80 80 0 0 1 203.6 102.0" />
        <path d="M 203.6 154.0 A 80 80 0 0 1 52.4 154.0" />
        <circle cx="48" cy="128" r="7.2" fill="currentColor" stroke="none" />
        <circle cx="208" cy="128" r="7.2" fill="currentColor" stroke="none" />
      </g>
      <g className={styles.zweiMonogram}>
        <g stroke="currentColor" strokeOpacity={0.38} strokeWidth={4.6} strokeLinecap="round">
          <path d="M 98 74 H 158" />
          <path d="M 98 182 H 158" />
        </g>
        <path
          d="M 88 94 H 168 L 88 162 H 168"
          stroke="currentColor"
          strokeWidth={7.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="88" cy="94" r="5.2" fill="currentColor" />
        <circle cx="168" cy="162" r="5.2" fill="currentColor" />
      </g>
    </>
  )
}

/**
 * Helios 全系统统一品牌 Loading 动效族：
 * - `aegis`：双丝折光液态盾（与 Pallas 登录页连续一致）；
 * - `atlas`：经纬星轨球仪（3D 投影经线与倾斜轨道呼吸）；
 * - `hermes`：双翼信使弧与身份中继节点；
 * - `chaos`：四弧/三弧反向谐振漩涡与静稳奇点；
 * - `zwei`：朱砂双环器皿与 Z 字徽标韵律。
 */
export function BrandLoader({
  brand,
  size = 'md',
  label,
  description,
  ariaLabel,
  color,
  className,
}: BrandLoaderProps) {
  const resolvedAriaLabel = ariaLabel ?? DEFAULT_ARIA_LABELS[brand]

  if (brand === 'aegis') {
    return (
      <AegisLoader
        size={size}
        label={label}
        description={description}
        ariaLabel={resolvedAriaLabel}
        color={color ?? BRAND_LOADER_COLORS.aegis}
        className={className}
      />
    )
  }

  const pixelSize = typeof size === 'number' ? size : SIZE_MAP[size]
  const resolvedColor = color ?? BRAND_LOADER_COLORS[brand]
  const style = { '--brand-loader-color': resolvedColor } as CSSProperties

  let mark: ReactNode
  switch (brand) {
    case 'atlas':
      mark = renderAtlasMark()
      break
    case 'hermes':
      mark = renderHermesMark()
      break
    case 'chaos':
      mark = renderChaosMark()
      break
    case 'zwei':
      mark = renderZweiMark()
      break
  }

  return (
    <div
      className={cn(styles.root, className)}
      style={style}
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
        {mark}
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
