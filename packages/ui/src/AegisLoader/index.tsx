import { BrandLoader, type BrandLoaderSize } from '../BrandLoader'

export type AegisLoaderSize = BrandLoaderSize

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

/**
 * Aegis 品牌双丝折光液态盾 Loading 动效（BrandLoader 的 `brand="aegis"` 语义封装，与 Pallas 保持 1:1 一致）。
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
  return (
    <BrandLoader
      brand="aegis"
      size={size}
      label={label}
      description={description}
      ariaLabel={ariaLabel}
      showEmblem={showKeyhole}
      color={color}
      className={className}
    />
  )
}
