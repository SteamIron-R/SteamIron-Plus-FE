import { useEffect, useState } from 'react'
import { getPriceVerdict } from '../../discovery/api/discoveryApi'

// [SteamIron-Plus] 지금 살까, 기다릴까 — 우리 가격 기록 기준 판정
const STYLE = {
  LOWEST: { label: '지금 사기 좋아요', className: 'bg-green-500/15 text-green-400 border-green-500/40' },
  NEAR_LOWEST: { label: '최저가 근처', className: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
  WAIT: { label: '기다려 보세요', className: 'bg-amber-500/10 text-amber-300 border-amber-500/30' },
  NOT_ON_SALE: { label: '할인 중 아님', className: 'bg-[var(--color-bg-surface-alt)] text-[var(--color-text-secondary)] border-[var(--color-border)]' },
  NOT_ENOUGH_DATA: { label: '기록 쌓는 중', className: 'bg-[var(--color-bg-surface-alt)] text-[var(--color-text-secondary)] border-[var(--color-border)]' },
}

function formatDate(value) {
  if (!value) return null
  const d = new Date(value)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export default function PriceVerdictBadge({ gameId }) {
  const [verdict, setVerdict] = useState(null)

  useEffect(() => {
    let cancelled = false
    getPriceVerdict(gameId)
      .then((v) => {
        if (!cancelled) setVerdict(v)
      })
      .catch(() => {
        if (!cancelled) setVerdict(null)
      })
    return () => {
      cancelled = true
    }
  }, [gameId])

  if (!verdict) return null
  const style = STYLE[verdict.verdict] ?? STYLE.NOT_ENOUGH_DATA
  const since = formatDate(verdict.trackingSince)

  return (
    <div className="mb-3 flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${style.className}`}>
          {style.label}
        </span>
        <span className="text-sm text-[var(--color-text-primary)]">{verdict.message}</span>
      </div>
      {since && (
        <span className="text-xs text-[var(--color-text-tertiary)]">
          {since}부터 기록한 가격 {verdict.recordCount}건 기준
        </span>
      )}
    </div>
  )
}
