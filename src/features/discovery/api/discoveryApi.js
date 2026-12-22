import axiosClient from '../../../shared/api/axiosClient'

// [SteamIron-Plus] 한국어 지원 게임 둘러보기
// BE DiscoveryGameResponse: { appId, name, capsuleImage, releaseDateText, releaseDate,
//   reviewLabel, reviewCount, positivePercent, finalPrice, discountPercent }
// BE DiscoveryThemeResponse: { key, label, tagId, count }

async function get(url, params) {
  const { data } = await axiosClient.get(url, { params })
  if (!data.success) {
    throw new Error(data.message ?? '목록을 불러오지 못했어요')
  }
  return data.data ?? []
}

export const getUpcoming = (limit = 40) => get('/api/discovery/upcoming', { limit })
export const getNewReleases = (days = 30, limit = 30) => get('/api/discovery/new', { days, limit })
export const getThemes = () => get('/api/discovery/themes')
export const getThemeGames = (key, limit = 30) => get(`/api/discovery/themes/${key}`, { limit })

// BE GET /api/games/{appId}/verdict: { verdict, message, currentPrice, lowestPrice, lowestAt, recordCount, trackingSince }
export async function getPriceVerdict(appId) {
  const { data } = await axiosClient.get(`/api/games/${appId}/verdict`)
  if (!data.success) {
    throw new Error(data.message ?? '판정을 불러오지 못했어요')
  }
  return data.data
}
