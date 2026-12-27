import type { AtlasProduct } from '../BrandColors'

export type BrandLoaderBrand = 'aegis' | AtlasProduct

export interface PerimeterPoint {
  x: number
  y: number
  theta: number
}

export const POINT_COUNT = 96
export const CYCLE_SPEED = 2.1

const CENTER = 128
const LIQUID_BASE_RADIUS = 64

function cubic(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const m = 1 - t
  return m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3
}

function quad(p0: number, p1: number, p2: number, t: number): number {
  const m = 1 - t
  return m * m * p0 + 2 * m * t * p1 + t * t * p2
}

/** 将顺时针闭合折线重采样为 96 个等弧长点，起点严格对齐 12 点钟方向 */
function sampleClosedContour(dense: Array<[number, number]>): PerimeterPoint[] {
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
}

/** 构建带二次贝塞尔圆角的多边形闭合路径，起点对齐顶点 0 圆角中点（12 点钟） */
function buildRoundedPolygon(
  vertices: Array<[number, number]>,
  cornerRadius: number,
  edgeSteps = 28,
  cornerSteps = 16
): PerimeterPoint[] {
  const n = vertices.length
  const corners = vertices.map((v, i) => {
    const prev = vertices[(i - 1 + n) % n]!
    const next = vertices[(i + 1) % n]!
    const dPrev = Math.hypot(prev[0] - v[0], prev[1] - v[1]) || 1
    const dNext = Math.hypot(next[0] - v[0], next[1] - v[1]) || 1
    const r = Math.min(cornerRadius, dPrev * 0.4, dNext * 0.4)
    return {
      v,
      inPt: [v[0] + ((prev[0] - v[0]) / dPrev) * r, v[1] + ((prev[1] - v[1]) / dPrev) * r] as [
        number,
        number,
      ],
      outPt: [v[0] + ((next[0] - v[0]) / dNext) * r, v[1] + ((next[1] - v[1]) / dNext) * r] as [
        number,
        number,
      ],
    }
  })

  const dense: Array<[number, number]> = []

  const addLine = (a: [number, number], b: [number, number], steps: number) => {
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }

  const addQuadRange = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    tStart: number,
    tEnd: number,
    steps: number
  ) => {
    for (let i = 0; i < steps; i++) {
      const t = tStart + (tEnd - tStart) * (i / steps)
      dense.push([quad(p0[0], p1[0], p2[0], t), quad(p0[1], p1[1], p2[1], t)])
    }
  }

  const halfCorner = Math.max(4, Math.floor(cornerSteps / 2))
  const c0 = corners[0]!
  addQuadRange(c0.inPt, c0.v, c0.outPt, 0.5, 1, halfCorner)

  for (let i = 0; i < n; i++) {
    const curr = corners[i]!
    const next = corners[(i + 1) % n]!
    addLine(curr.outPt, next.inPt, edgeSteps)
    if (i < n - 1) {
      addQuadRange(next.inPt, next.v, next.outPt, 0, 1, cornerSteps)
    } else {
      addQuadRange(c0.inPt, c0.v, c0.outPt, 0, 0.5, halfCorner)
    }
  }

  return sampleClosedContour(dense)
}

/** Aegis：经典尖顶盾牌（与 Pallas AegisLoader 1:1 保持一致） */
function buildShieldContour(): PerimeterPoint[] {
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

  return sampleClosedContour(dense)
}

/** Atlas：柔角正六边形（尖顶对称，面积与 Aegis 盾视觉等重） */
function buildHexagonContour(): PerimeterPoint[] {
  const r = 92
  const vertices: Array<[number, number]> = []
  for (let i = 0; i < 6; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 3
    vertices.push([CENTER + Math.cos(angle) * r, CENTER + Math.sin(angle) * r])
  }
  return buildRoundedPolygon(vertices, 14)
}

/** Hermes：流线柔角菱形（具备方向感与速度张力） */
function buildDiamondContour(): PerimeterPoint[] {
  const rx = 100
  const ry = 102
  const vertices: Array<[number, number]> = [
    [CENTER, CENTER - ry],
    [CENTER + rx, CENTER],
    [CENTER, CENTER + ry],
    [CENTER - rx, CENTER],
  ]
  return buildRoundedPolygon(vertices, 22, 34, 22)
}

/** Chaos：正圆奇点场 */
function buildCircleContour(): PerimeterPoint[] {
  const r = 82
  const dense: Array<[number, number]> = []
  const steps = 256
  for (let i = 0; i < steps; i++) {
    const angle = -Math.PI / 2 + (i / steps) * Math.PI * 2
    dense.push([CENTER + Math.cos(angle) * r, CENTER + Math.sin(angle) * r])
  }
  return sampleClosedContour(dense)
}

/** Zwei：温润超椭圆器皿（n=4 Squircle，视觉面积与 Aegis 盾几乎完全一致） */
function buildSquircleContour(): PerimeterPoint[] {
  const a = 76
  const dense: Array<[number, number]> = []
  const steps = 256
  for (let i = 0; i < steps; i++) {
    const phi = -Math.PI / 2 + (i / steps) * Math.PI * 2
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    dense.push([
      CENTER + a * Math.sign(c) * Math.sqrt(Math.abs(c)),
      CENTER + a * Math.sign(s) * Math.sqrt(Math.abs(s)),
    ])
  }
  return sampleClosedContour(dense)
}

export const BRAND_CONTOURS: Record<BrandLoaderBrand, PerimeterPoint[]> = {
  aegis: buildShieldContour(),
  atlas: buildHexagonContour(),
  hermes: buildDiamondContour(),
  chaos: buildCircleContour(),
  zwei: buildSquircleContour(),
}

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

/** 计算给定系统在时间相位 t 的双丝折光液态轮廓路径与液化程度 */
export function computeLiquidContour(
  brand: BrandLoaderBrand,
  t: number,
  phaseOffset = 0,
  radiusScale = 1
): { d: string; melt: number } {
  const basePoints = BRAND_CONTOURS[brand]
  const wave = 0.5 - 0.5 * Math.cos(t - phaseOffset)
  const melt = Math.pow(wave, 1.05)
  const baseR = LIQUID_BASE_RADIUS * radiusScale

  const pts = new Array<[number, number]>(POINT_COUNT)
  for (let i = 0; i < POINT_COUNT; i++) {
    const sp = basePoints[i]!
    const th = sp.theta

    const cap =
      Math.sin(2 * th + t - phaseOffset) * 8.5 +
      Math.cos(3 * th - t * 1.5 + phaseOffset * 0.7) * 5.2 +
      Math.sin(4 * th + t * 2) * 2.4

    const r = baseR + cap
    const lx = CENTER + Math.cos(th) * r
    const ly = CENTER + Math.sin(th) * r

    const sx = CENTER + (sp.x - CENTER) * radiusScale
    const sy = CENTER + (sp.y - CENTER) * radiusScale

    pts[i] = [sx + (lx - sx) * melt, sy + (ly - sy) * melt]
  }

  return { d: pointsToSmoothPath(pts), melt }
}

export const INITIAL_CONTOURS: Record<BrandLoaderBrand, { primary: string; echo: string }> = {
  aegis: {
    primary: computeLiquidContour('aegis', 0, 0, 1).d,
    echo: computeLiquidContour('aegis', 0, 0.38, 1.07).d,
  },
  atlas: {
    primary: computeLiquidContour('atlas', 0, 0, 1).d,
    echo: computeLiquidContour('atlas', 0, 0.38, 1.07).d,
  },
  hermes: {
    primary: computeLiquidContour('hermes', 0, 0, 1).d,
    echo: computeLiquidContour('hermes', 0, 0.38, 1.07).d,
  },
  chaos: {
    primary: computeLiquidContour('chaos', 0, 0, 1).d,
    echo: computeLiquidContour('chaos', 0, 0.38, 1.07).d,
  },
  zwei: {
    primary: computeLiquidContour('zwei', 0, 0, 1).d,
    echo: computeLiquidContour('zwei', 0, 0.38, 1.07).d,
  },
}
