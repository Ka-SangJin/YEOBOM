import type { ComparisonReport, ReportTone } from './report-types'

const WIDTH = 800
const FONT =
  '"Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Hiragino Sans", "Microsoft YaHei", Arial, sans-serif'
const INK = '#183830'
const MUTED = '#50675D'
const GREEN = '#165B49'
const palette: Record<ReportTone, { bg: string; fg: string }> = {
  higher: { bg: '#FCEAE7', fg: '#9D312C' },
  review: { bg: '#FFF3D8', fg: '#785214' },
  other: { bg: '#E7F2EB', fg: '#165B49' },
}

function lines(ctx: CanvasRenderingContext2D, value: string, maxWidth: number): string[] {
  // Wrap at word boundaries when possible and split long names/CJK text safely.
  const result: string[] = []
  for (const paragraph of value.split(/\r?\n/)) {
    let line = ''
    for (const token of paragraph.split(/(\s+)/u)) {
      if (!token) continue
      if (ctx.measureText(line + token).width <= maxWidth) {
        line += token
      } else {
        if (line.trim()) result.push(line.trimEnd())
        line = ''
        for (const char of Array.from(token.trimStart())) {
          if (line && ctx.measureText(line + char).width > maxWidth) {
            result.push(line)
            line = ''
          }
          line += char
        }
      }
    }
    result.push(line.trimEnd())
  }
  return result
}

function paint(
  ctx: CanvasRenderingContext2D,
  report: ComparisonReport,
  date: string,
  draw: boolean,
): number {
  let y = 0
  const width = WIDTH - 80
  const left = 40
  const card = (x: number, top: number, w: number, h: number, color: string, radius = 18) => {
    if (!draw) return
    ctx.fillStyle = color
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, top, w, h, radius)
    else ctx.rect(x, top, w, h)
    ctx.fill()
  }
  function text(
    value: string,
    x: number,
    top: number,
    w: number,
    size = 23,
    color = INK,
    bold = false,
    render = draw,
  ) {
    ctx.font = `${bold ? 700 : 400} ${size}px ${FONT}`
    ctx.textBaseline = 'top'
    ctx.fillStyle = color
    const wrapped = lines(ctx, value, w)
    const height = Math.ceil(size * 1.4)
    if (render) wrapped.forEach((line, i) => ctx.fillText(line, x, top + height * i))
    return wrapped.length * height
  }
  function paragraph(value: string, size = 23, color = INK, bold = false, gap = 10) {
    y += text(value, left, y, width, size, color, bold) + gap
  }
  // Measure and draw the same layout. Never clip long translated text.
  const headerHeight = 32 + text('YEOBOM', left, 32, width, 31, '#DBF3E9', true, false) + 10
  const titleHeight = text(report.title, left, headerHeight, width, 36, '#FFFFFF', true, false)
  const dateHeight = text(
    `${report.labels.date}: ${date}`,
    left,
    headerHeight + titleHeight + 12,
    width,
    20,
    '#DBF3E9',
    false,
    false,
  )
  const headerEnd = headerHeight + titleHeight + 12 + dateHeight + 28
  card(0, 0, WIDTH, headerEnd, GREEN, 0)
  text('YEOBOM', left, 32, width, 31, '#DBF3E9', true)
  text(report.title, left, headerHeight, width, 36, '#FFFFFF', true)
  text(
    `${report.labels.date}: ${date}`,
    left,
    headerHeight + titleHeight + 12,
    width,
    20,
    '#DBF3E9',
  )
  y = headerEnd + 25
  paragraph(report.summary, 29, INK, true, 15)
  paragraph(report.total.label, 20, MUTED, false, 3)
  paragraph(report.total.value, 36, GREEN, true, 20)

  const statWidth = (width - 20) / 3
  const statHeight =
    Math.max(
      ...report.stats.map((s) =>
        text(s.label, 0, 0, statWidth - 24, 17, palette[s.tone].fg, false, false),
      ),
    ) + 58
  // Height measurement above must not draw the temporary text.
  report.stats.forEach((stat, i) => {
    const x = left + i * (statWidth + 10)
    const colors = palette[stat.tone]
    card(x, y, statWidth, statHeight, colors.bg)
    text(String(stat.value), x + 12, y + 10, statWidth - 24, 30, colors.fg, true)
    text(stat.label, x + 12, y + 51, statWidth - 24, 17, colors.fg)
  })
  y += statHeight + 20
  if (report.extra) {
    paragraph(report.extra.label, 20, MUTED, false, 3)
    paragraph(report.extra.value, 32, palette.higher.fg, true, 16)
  }
  paragraph(report.note, 19, MUTED, false, 22)
  paragraph(report.labels.items, 26, INK, true, 12)
  const dense = report.rows.length > 30
  for (const row of report.rows) {
    const start = y
    const inset = left + 18
    const innerWidth = width - 36
    const half = (innerWidth - 18) / 2
    // Measure the row in a separate pass, then paint its background first.
    function rowContent(render: boolean) {
      let cursor = start + (dense ? 10 : 16)
      const p = (
        value: string,
        x: number,
        top: number,
        w: number,
        size: number,
        color: string,
        bold = false,
      ) => {
        if (render) return text(value, x, top, w, size, color, bold)
        ctx.font = `${bold ? 700 : 400} ${size}px ${FONT}`
        return lines(ctx, value, w).length * Math.ceil(size * 1.4)
      }
      cursor += p(row.name, inset, cursor, innerWidth, dense ? 22 : 25, INK, true) + 4
      cursor +=
        p(row.status, inset, cursor, innerWidth, dense ? 17 : 19, palette[row.tone].fg, true) +
        (dense ? 3 : 6)
      if (row.menuName && row.menuName !== row.name) {
        cursor +=
          p(`${report.labels.menu}: ${row.menuName}`, inset, cursor, innerWidth, 19, MUTED) + 4
      }
      cursor +=
        p(
          `${report.labels.quantity}: ${row.quantity}`,
          inset,
          cursor,
          innerWidth,
          dense ? 17 : 19,
          MUTED,
        ) + (dense ? 4 : 8)
      const priceTop = cursor
      const columns = [
        { label: report.labels.menuPrice, value: row.menuPrice, x: inset },
        { label: report.labels.receiptPrice, value: row.receiptPrice, x: inset + half + 18 },
      ]
      cursor += Math.max(
        ...columns.map(({ label, value, x }) => {
          const h = p(label, x, priceTop, half, dense ? 16 : 18, MUTED)
          return h + p(value, x, priceTop + h + 2, half, dense ? 21 : 24, INK, true) + 2
        }),
      )
      if (row.difference !== null) {
        cursor +=
          6 +
          p(
            `${report.labels.difference}: ${row.difference}`,
            inset,
            cursor + 6,
            innerWidth,
            dense ? 19 : 22,
            palette[row.tone].fg,
            true,
          )
      }
      if (row.reason) {
        cursor += 7 + p(row.reason, inset, cursor + 7, innerWidth, 19, MUTED)
      }
      return cursor + (dense ? 10 : 16)
    }
    const end = rowContent(false)
    card(left, start, width, end - start, '#FFFFFF')
    if (draw) {
      card(left, start + 12, 5, end - start - 24, palette[row.tone].fg, 3)
      rowContent(true)
    }
    y = end + (dense ? 7 : 12)
  }
  if (report.advice) {
    y += 12
    paragraph(report.labels.korean, 25, INK, true, 7)
    paragraph(report.advice.korean, 25, GREEN, true, 10)
    if (report.advice.translation) paragraph(report.advice.translation, 21, MUTED, false, 10)
  }
  y += 10
  paragraph(report.scope, 18, MUTED, false, 0)
  return y + 28
}

export async function createReportImage(
  report: ComparisonReport,
): Promise<{ blob: Blob; filename: string; width: number; height: number }> {
  await document.fonts?.ready
  const now = new Date()
  const date =
    new Intl.DateTimeFormat(report.locale, {
      timeZone: 'Asia/Seoul',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(now) + ' (KST)'
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const height = Math.ceil(paint(ctx, report, date, false))
  // Stay below common mobile canvas memory/height limits.
  if (height > 15000 || WIDTH * height > 12000000)
    throw new Error('Report exceeds image size limit')
  canvas.width = WIDTH
  canvas.height = height
  ctx.fillStyle = '#F1F5F1'
  ctx.fillRect(0, 0, WIDTH, height)
  paint(ctx, report, date, true)
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('Image encoding failed'))),
      'image/png',
    )
  })
  canvas.width = 0
  canvas.height = 0
  return {
    blob,
    filename: `YEOBOM-${now.toISOString().replace(/[:.]/g, '-')}.png`,
    width: WIDTH,
    height,
  }
}
