import { useEffect, useState, type ReactNode } from 'react'
import { getBrandLogoUrl } from '@atlas/shared'

const preloadedUrls = new Set<string>()
const loadedUrls = new Set<string>()

function getBrandFallbackMark(brandId?: string, className?: string): ReactNode {
  switch (brandId?.trim().toLowerCase()) {
    case 'atlas':
    case 'portal':
      return (
        <svg viewBox="0 0 256 256" className={className} aria-hidden="true">
          <g
            fill="none"
            stroke="#1677FF"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="128" cy="128" r="82" />
            <ellipse cx="128" cy="128" rx="36" ry="82" />
            <path d="M48 128h160" />
            <path d="M62 86c42 18 90 18 132 0" />
            <path d="M62 170c42-18 90-18 132 0" />
            <path d="M42 166c50-48 104-76 174-74" />
            <circle cx="42" cy="166" r="10" fill="#1677FF" stroke="none" />
            <circle cx="216" cy="92" r="10" fill="#1677FF" stroke="none" />
          </g>
        </svg>
      )
    case 'hermes':
      return (
        <svg viewBox="0 0 256 256" className={className} aria-hidden="true">
          <g
            fill="none"
            stroke="#B94E20"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M40 132c22-58 76-92 138-76" />
            <path d="M216 116c-14 58-66 96-128 84" />
            <path d="M48 144h84l-28 24H64" />
            <path d="M66 116h86l-26 22H54" />
            <path d="M160 72l22-16 22 16" />
            <circle cx="40" cy="132" r="10" fill="#B94E20" stroke="none" />
            <circle cx="178" cy="56" r="10" fill="#B94E20" stroke="none" />
            <circle cx="216" cy="116" r="10" fill="#B94E20" stroke="none" />
          </g>
        </svg>
      )
    case 'chaos':
      return (
        <svg viewBox="0 0 256 256" className={className} aria-hidden="true">
          <g
            fill="none"
            stroke="#545D6B"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M66 54a94 94 0 0 1 92-16" />
            <path d="M190 58a94 94 0 0 1 20 96" />
            <path d="M190 188a94 94 0 0 1-96 20" />
            <path d="M62 190a94 94 0 0 1-18-96" />
            <path d="M82 92a58 58 0 0 1 84-6" />
            <path d="M176 112a58 58 0 0 1-22 68" />
            <path d="M124 184a58 58 0 0 1-50-54" />
            <circle cx="128" cy="128" r="28" fill="#545D6B" stroke="none" />
            <circle cx="48" cy="78" r="9" fill="#545D6B" stroke="none" />
            <circle cx="206" cy="174" r="9" fill="#545D6B" stroke="none" />
          </g>
        </svg>
      )
    case 'zwei':
      return (
        <svg viewBox="0 0 256 256" className={className} aria-hidden="true">
          <g
            fill="none"
            stroke="#E8503A"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="128" cy="128" r="88" />
            <path d="M70 82h104L82 174h104" />
            <path d="M82 66h92" />
            <path d="M82 190h92" />
            <circle cx="70" cy="82" r="10" fill="#E8503A" stroke="none" />
            <circle cx="186" cy="174" r="10" fill="#E8503A" stroke="none" />
          </g>
        </svg>
      )
    default:
      return null
  }
}

export function preloadBrandLogos(ids: readonly string[]) {
  if (typeof window === 'undefined') return
  for (const id of ids) {
    const url = getBrandLogoUrl(id)
    if (!url || preloadedUrls.has(url)) continue
    preloadedUrls.add(url)
    const image = new window.Image()
    image.onload = () => {
      loadedUrls.add(url)
    }
    image.src = url
  }
}

export interface BrandLogoProps {
  brandId?: string
  src?: string
  className?: string
  fallback?: ReactNode
}

export function BrandLogo({ brandId, src, className, fallback }: BrandLogoProps) {
  const resolvedSrc = src ?? getBrandLogoUrl(brandId)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(() =>
    resolvedSrc && loadedUrls.has(resolvedSrc) ? resolvedSrc : null
  )
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  useEffect(() => {
    if (!resolvedSrc || loadedUrls.has(resolvedSrc) || failedSrc === resolvedSrc) return
    const image = new window.Image()
    let active = true
    image.onload = () => {
      loadedUrls.add(resolvedSrc)
      if (active) setLoadedSrc(resolvedSrc)
    }
    image.onerror = () => {
      if (active) setFailedSrc(resolvedSrc)
    }
    image.src = resolvedSrc
    return () => {
      active = false
    }
  }, [resolvedSrc, failedSrc])

  const isFailed = Boolean(resolvedSrc && failedSrc === resolvedSrc)
  const isLoaded = Boolean(
    resolvedSrc && (loadedUrls.has(resolvedSrc) || loadedSrc === resolvedSrc)
  )

  if (resolvedSrc && isLoaded && !isFailed) {
    return (
      <img
        src={resolvedSrc}
        alt=""
        aria-hidden="true"
        className={className}
        onError={() => setFailedSrc(resolvedSrc)}
      />
    )
  }

  return getBrandFallbackMark(brandId, className) ?? fallback ?? null
}
