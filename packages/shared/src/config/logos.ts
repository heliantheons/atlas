const LOGO_BASE_URL = (
  (import.meta.env.VITE_LOGO_BASE_URL as string | undefined) ||
  'https://asset.heliannuuthus.com/logos'
).replace(/\/+$/, '')

const BRAND_SLUG_MAP: Readonly<Record<string, string>> = {
  aegis: 'aegis',
  pallas: 'pallas',
  piris: 'pallas',
  ciris: 'pallas',
  iris: 'iris',
  atlas: 'atlas',
  hermes: 'hermes',
  chaos: 'chaos',
  ambrosia: 'ambrosia',
  zwei: 'zwei',
  pzwei: 'zwei',
  czwei: 'zwei',
  ui: 'ui',
  'pi-web': 'pi-web',
  hephaestus: 'hephaestus',
  blacksmith: 'blacksmith',
}

const LEGACY_LOGO_RE = /(?:^|\/)(?:logos\/)?([a-z0-9-]+)\.svg(?:[?#].*)?$/i

/** 根据应用或服务 ID 获取 R2 上的品牌 Logo 地址 */
export function getBrandLogoUrl(id?: string): string | undefined {
  if (!id) return undefined
  const slug = BRAND_SLUG_MAP[id.trim().toLowerCase()]
  return slug ? `${LOGO_BASE_URL}/${slug}.png` : undefined
}

/**
 * 解析应用或服务展示 Logo：
 * - 若传入旧的本地/网关 `/logos/<name>.svg` 路径且存在对应 R2 Logo，自动升级为 R2 PNG
 * - 若未配置 `logoUrl`，按 `fallbackId` 匹配对应品牌 Logo
 */
export function resolveBrandLogoUrl(logoUrl?: string, fallbackId?: string): string | undefined {
  const trimmed = logoUrl?.trim()
  if (trimmed) {
    const match = trimmed.match(LEGACY_LOGO_RE)
    if (match?.[1]) {
      const upgraded = getBrandLogoUrl(match[1])
      if (upgraded) return upgraded
    }
    return trimmed
  }
  return getBrandLogoUrl(fallbackId)
}
