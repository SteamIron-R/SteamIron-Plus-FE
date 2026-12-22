import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FaBell, FaSteam } from 'react-icons/fa'
import SearchTopBar from '../shared/components/SearchTopBar'
import { getGameDetail, refreshGame } from '../features/game/api/gameApi'
import {
  getNewReleases,
  getThemeGames,
  getThemes,
  getUpcoming,
} from '../features/discovery/api/discoveryApi'

// [SteamIron-Plus] 한국어를 지원하는 게임 둘러보기
//  - 곧 나오는 게임: 출시일이 정해진 게임, 가까운 날짜 순
//  - 새로 나온 게임: 최근 30일, 평가가 많은 순
//  - 테마별: 스팀 태그 기준
// 게임을 누르면 우리 상세 화면으로 간다. 아직 DB에 없는 게임은 스팀 정보로 먼저 등록한 뒤 이동한다.
// 상세 화면에서 바로 목표가 알림을 걸 수 있다 — 단순히 목록을 보는 사이트와 다른 점.

const TABS = [
  { key: 'upcoming', label: '곧 나오는 게임' },
  { key: 'new', label: '새로 나온 게임' },
  { key: 'themes', label: '테마별' },
]

const DAY_MS = 24 * 60 * 60 * 1000

function dayDiff(dateStr) {
  if (!dateStr) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(`${dateStr}T00:00:00`)
  return Math.round((d - today) / DAY_MS)
}

function relativeLabel(dateStr) {
  const diff = dayDiff(dateStr)
  if (diff === null) return null
  if (diff === 0) return '오늘'
  if (diff === 1) return '내일'
  if (diff > 1) return `D-${diff}`
  if (diff === -1) return '어제'
  if (diff >= -30) return `${-diff}일 전`
  return null // 한 달보다 오래된 게임은 상대 날짜를 붙이지 않는다
}

function reviewTone(percent) {
  if (percent == null) return 'text-[var(--color-text-tertiary)]'
  if (percent >= 80) return 'text-green-400'
  if (percent >= 70) return 'text-emerald-300'
  if (percent >= 40) return 'text-amber-300'
  return 'text-red-400'
}

function GameRow({ game, onOpen, opening }) {
  const rel = relativeLabel(game.releaseDate)
  return (
    <div
      onClick={() => onOpen(game)}
      className={`flex items-center gap-5 mb-2.5 p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] cursor-pointer transition-colors duration-150 hover:bg-[var(--color-bg-surface-alt)] hover:border-[var(--color-border-hover)] ${opening ? 'opacity-60' : ''}`}
    >
      <div className="w-[150px] h-[56px] rounded-lg overflow-hidden flex-shrink-0 bg-black">
        {game.capsuleImage && <img src={game.capsuleImage} alt="" className="w-full h-full object-cover" loading="lazy" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="whitespace-nowrap overflow-hidden text-ellipsis text-[var(--color-text-heading)] font-medium" title={game.name}>
          {game.name}
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
          {rel && <span className="px-1.5 py-0.5 rounded bg-[var(--color-bg-surface-alt)] font-semibold">{rel}</span>}
          <span>{game.releaseDateText}</span>
          <span className="px-1.5 py-0.5 rounded border border-[var(--color-border)]">한국어 지원</span>
        </div>
      </div>

      <div className="w-[170px] flex-shrink-0 text-right text-xs">
        {game.reviewLabel ? (
          <>
            <div className={`font-semibold ${reviewTone(game.positivePercent)}`}>{game.reviewLabel}</div>
            <div className="text-[var(--color-text-tertiary)]">
              한국어 평가 {game.reviewCount.toLocaleString()}개{game.positivePercent != null ? ` · ${game.positivePercent}%` : ''}
            </div>
          </>
        ) : (
          <span className="text-[var(--color-text-tertiary)]">평가 없음</span>
        )}
      </div>

      <div className="w-[130px] flex-shrink-0 text-right text-sm">
        {game.finalPrice == null ? (
          <span className="text-[var(--color-text-tertiary)]">
            {dayDiff(game.releaseDate) == null || dayDiff(game.releaseDate) >= 0 ? '출시 전' : '가격 정보 없음'}
          </span>
        ) : game.finalPrice === 0 ? (
          <span className="text-green-400 font-semibold">무료</span>
        ) : (
          <span className="text-[var(--color-text-heading)] font-semibold">
            {game.discountPercent > 0 && <span className="mr-1.5 text-green-400">-{game.discountPercent}%</span>}
            {game.finalPrice.toLocaleString()}원
          </span>
        )}
      </div>
    </div>
  )
}

export default function DiscoverPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') || 'upcoming'
  const themeKey = searchParams.get('theme')

  const [games, setGames] = useState([])
  const [themes, setThemes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [openingId, setOpeningId] = useState(null)
  const [openError, setOpenError] = useState(null)

  const setTab = (next) => setSearchParams({ tab: next })
  const setTheme = (key) => setSearchParams({ tab: 'themes', theme: key })

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    let request
    if (tab === 'new') request = getNewReleases(30, 30)
    else if (tab === 'themes') request = themeKey ? getThemeGames(themeKey, 30) : Promise.resolve([])
    else request = getUpcoming(40)

    const themeRequest = tab === 'themes' && themes.length === 0 ? getThemes() : Promise.resolve(null)

    Promise.all([request, themeRequest])
      .then(([list, themeList]) => {
        if (cancelled) return
        setGames(list)
        if (themeList) setThemes(themeList)
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message ?? err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, themeKey])

  // 우리 DB에 있으면 바로, 없으면 스팀 정보로 등록(refresh)한 뒤 상세 화면으로
  const openGame = async (game) => {
    if (openingId) return
    setOpeningId(game.appId)
    setOpenError(null)
    try {
      await getGameDetail(game.appId)
    } catch (err) {
      if (err.response?.status !== 404) {
        setOpenError('게임 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')
        setOpeningId(null)
        return
      }
      try {
        await refreshGame(game.appId)
      } catch {
        setOpenError('스팀에서 이 게임 정보를 가져오지 못했어요. 출시 전이라 정보가 부족할 수 있어요.')
        setOpeningId(null)
        return
      }
    }
    setOpeningId(null)
    navigate(`/games/${game.appId}`)
  }

  const tabClass = (name) =>
    `px-6 py-2.5 cursor-pointer text-sm transition-colors duration-150 ${tab === name
      ? 'font-bold text-[var(--color-text-heading)] border-b-2 border-green-400'
      : 'font-normal text-[var(--color-text-secondary)] border-b-2 border-transparent hover:text-[var(--color-text-primary)]'
    }`

  const stateBoxClass = 'mb-2.5 p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-center text-[var(--color-text-secondary)] text-sm'

  const description = {
    upcoming: '출시일이 정해진 게임만, 가까운 날짜 순이에요.',
    new: '최근 30일 안에 나온 게임을 한국어 평가가 많은 순으로 모았어요.',
    themes: '테마를 고르면 한국어를 지원하는 게임을 보여 드려요.',
  }[tab]

  return (
    <div className="min-h-screen bg-[var(--color-bg-page)] text-[var(--color-text-primary)]">
      <div className="max-w-[1100px] mx-auto p-5">
        <SearchTopBar />

        <div className="mt-8 flex flex-col items-center gap-2">
          <h1 className="text-xl font-bold text-[var(--color-text-heading)]">한글 게임 둘러보기</h1>
          <p className="text-sm text-[var(--color-text-secondary)] flex items-center gap-1.5">
            <FaBell className="text-green-400" /> 마음에 드는 게임은 상세 화면에서 목표가 알림을 걸 수 있어요.
          </p>
        </div>

        <div className="flex justify-center mt-6">
          <div className="flex gap-1 border-b border-[var(--color-border)]">
            {TABS.map((t) => (
              <div key={t.key} className={tabClass(t.key)} onClick={() => setTab(t.key)}>
                {t.label}
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 mb-3 text-center text-xs text-[var(--color-text-tertiary)]">{description}</p>

        {tab === 'themes' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 mb-5">
            {themes.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTheme(t.key)}
                className={`p-3 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${themeKey === t.key
                  ? 'border-green-400 bg-green-500/10'
                  : 'border-[var(--color-border)] bg-[var(--color-bg-surface)] hover:border-[var(--color-border-hover)]'
                }`}
              >
                <div className="text-sm font-semibold text-[var(--color-text-heading)]">{t.label}</div>
                <div className="text-xs text-[var(--color-text-tertiary)]">{t.count.toLocaleString()}개</div>
              </button>
            ))}
          </div>
        )}

        {openError && <div className={`${stateBoxClass} text-red-400`}>{openError}</div>}

        {loading ? (
          <div className={stateBoxClass}>불러오는 중...</div>
        ) : error ? (
          <div className={`${stateBoxClass} text-red-400`}>{error}</div>
        ) : tab === 'themes' && !themeKey ? (
          <div className={stateBoxClass}>위에서 테마를 골라 주세요.</div>
        ) : games.length === 0 ? (
          <div className={stateBoxClass}>보여 줄 게임이 없어요.</div>
        ) : (
          games.map((g) => (
            <GameRow key={g.appId} game={g} onOpen={openGame} opening={openingId === g.appId} />
          ))
        )}

        <p className="mt-6 text-center text-xs text-[var(--color-text-tertiary)] flex items-center justify-center gap-1.5">
          <FaSteam /> 목록·평가·가격은 스팀 상점 기준이며 몇 시간마다 갱신돼요. 구매 전에 스팀에서 한 번 더 확인해 주세요.
        </p>
      </div>
    </div>
  )
}
