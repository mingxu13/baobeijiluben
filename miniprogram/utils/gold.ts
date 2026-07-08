/**
 * 每日金价工具模块
 * 金价数据获取、持仓管理、收益计算
 */

// ==================== 数据模型 ====================

// 金价数据
export interface GoldPrice {
  name: string          // 品种名称（如"Au99.99"）
  price: number         // 当前价格（元/克）
  change: number        // 涨跌额
  changePercent: number // 涨跌幅(%)
  high: number          // 最高价
  low: number           // 最低价
  open: number          // 开盘价
  close: number         // 昨收价
  updateTime: string    // 更新时间
}

// 金价市场数据（缓存）
export interface GoldMarketData {
  prices: GoldPrice[]
  fetchTime: number     // 拉取时间戳
}

// 持仓记录
export interface GoldHolding {
  id: string
  name: string          // 品种名称
  buyPrice: number      // 买入价格（元/克）
  grams: number         // 持有克数
  buyDate: string       // 买入日期 YYYY-MM-DD
  note: string          // 备注
  createTime: number    // 创建时间戳
}

// 持仓汇总
export interface HoldingSummary {
  totalGrams: number       // 总克数
  totalCost: number        // 总成本
  totalValue: number       // 当前总价值
  totalProfit: number      // 总盈亏
  totalProfitPercent: number // 总盈亏百分比
}

// ==================== 金价 API ====================

// 缓存策略：
// CACHE_KEY  — 带有效期的短期缓存（5分钟），用于减少请求频率
// LAST_KEY   — 最近一次成功获取的数据（不过期），API全部失败时兜底
const CACHE_KEY = 'gold_market_data'
const LAST_KEY = 'gold_last_success_data'
const CACHE_DURATION = 5 * 60 * 1000 // 5分钟缓存

// 获取带有效期的缓存
const getCachedData = (): GoldMarketData | null => {
  try {
    const data = wx.getStorageSync(CACHE_KEY) as GoldMarketData
    if (data && (Date.now() - data.fetchTime) < CACHE_DURATION) {
      return data
    }
  } catch (e) {
    // ignore
  }
  return null
}

// 获取最近一次成功的数据（不过期，仅在API全部失败时兜底）
const getLastSuccessData = (): GoldMarketData | null => {
  try {
    return wx.getStorageSync(LAST_KEY) as GoldMarketData || null
  } catch (e) {
    return null
  }
}

// 写入缓存（同时更新短期缓存和最近成功数据）
const setCachedData = (data: GoldMarketData): void => {
  try {
    wx.setStorageSync(CACHE_KEY, data)
    wx.setStorageSync(LAST_KEY, data)
  } catch (e) {
    // ignore
  }
}

// ==================== 多 API 数据源 ====================

// Tmini 返回的金属名称 → 显示名称映射
const TMINI_NAME_MAP: Record<string, string> = {
  '今日金价': '今日金价',
  '黄金_9999': 'Au99.99',
  '黄金_T+D': 'Au(T+D)',
  '黄金_9995': 'Au99.95',
  '伦敦金(现货)': '现货黄金',
  '纽约黄金': '纽约黄金',
  '白银': '白银',
  '铂金': '铂金',
  '钯金': '钯金',
}

// 封装 wx.request 为 Promise，带超时控制
const wxRequest = (url: string, timeout = 8000): Promise<any> => {
  return new Promise((resolve, reject) => {
    console.log('[Gold] Requesting:', url)
    wx.request({
      url,
      method: 'GET',
      timeout,
      success: (res) => {
        console.log('[Gold] Response status:', res.statusCode, 'from:', url)
        resolve(res.data)
      },
      fail: (err) => {
        console.error('[Gold] Request failed:', url, JSON.stringify(err))
        reject(err)
      },
    })
  })
}

// API 1 — Tmini（免费、无需注册，10次/分钟）
const fetchFromTmini = async (): Promise<GoldPrice[]> => {
  const resp = await wxRequest('https://tmini.net/api/gold-price?type=json')
  if (!resp || !Array.isArray(resp.metals)) {
    throw new Error('tmini: invalid response')
  }

  const prices: GoldPrice[] = []
  const defaultTime = formatNow()

  for (const item of resp.metals) {
    const rawName = item.name || ''
    const displayName = TMINI_NAME_MAP[rawName]
    if (!displayName) continue

    const price = parseFloat(item.sell_price) || parseFloat(item.today_price) || 0
    if (price <= 0) continue

    const openPrice = parseFloat(item.today_price) || price
    const high = parseFloat(item.high_price) || price
    const low = parseFloat(item.low_price) || price
    const changeVal = roundTo(price - openPrice, 2)
    const changePct = openPrice > 0 ? roundTo((changeVal / openPrice) * 100, 2) : 0
    const updateTime = item.updated || defaultTime

    prices.push({
      name: displayName,
      price: roundTo(price, 2),
      change: changeVal,
      changePercent: changePct,
      high: roundTo(high, 2),
      low: roundTo(low, 2),
      open: roundTo(openPrice, 2),
      close: roundTo(openPrice, 2),
      updateTime,
    })
  }

  if (prices.length === 0) throw new Error('tmini: no valid prices')
  return prices
}

// API 2 — 韩小韩 vvhan（备用）
const fetchFromVvhan = async (): Promise<GoldPrice[]> => {
  const resp = await wxRequest('https://api.vvhan.com/api/goldPrice')
  if (!resp || !resp.success) {
    throw new Error('vvhan: invalid response')
  }
  const items = Array.isArray(resp.data) ? resp.data : (resp.info ? [resp.info] : [])
  if (items.length === 0) throw new Error('vvhan: empty data')

  const prices: GoldPrice[] = []
  const updateTime = resp.update_time || resp.updateTime || formatNow()

  for (const item of items) {
    const name = item.name || item.typename || ''
    const price = parseFloat(item.price) || parseFloat(item.latestpri) || 0
    if (price <= 0) continue
    const change = parseFloat(item.change) || parseFloat(item.limit) || 0
    const changePct = parseFloat(item.changePercent) || parseFloat(item.changepercent) || 0
    const high = parseFloat(item.high) || parseFloat(item.maxpri) || price
    const low = parseFloat(item.low) || parseFloat(item.minpri) || price
    const open = parseFloat(item.open) || parseFloat(item.openpri) || price
    const close = parseFloat(item.close) || parseFloat(item.yespri) || roundTo(price - change, 2)

    prices.push({
      name: name || 'Au99.99',
      price: roundTo(price, 2),
      change: roundTo(change, 2),
      changePercent: roundTo(changePct, 2),
      high: roundTo(high, 2),
      low: roundTo(low, 2),
      open: roundTo(open, 2),
      close: roundTo(close, 2),
      updateTime,
    })
  }
  if (prices.length === 0) throw new Error('vvhan: no valid prices')
  return prices
}

// 按顺序尝试多个API，第一个成功即返回
const fetchGoldPriceFromApi = async (): Promise<GoldPrice[] | null> => {
  const apis = [fetchFromTmini, fetchFromVvhan]

  for (const apiFn of apis) {
    try {
      const prices = await apiFn()
      if (prices && prices.length > 0) {
        console.log('[Gold] API success:', prices[0].name, prices[0].price)
        return prices
      }
    } catch (e) {
      console.warn('[Gold] API failed, trying next:', e)
    }
  }
  console.error('[Gold] All APIs failed')
  return null
}

// 固定兜底数据 — 仅在没有任何缓存时使用
// 显示为"参考价格"让用户知道这不是实时数据
const getStaticFallbackPrices = (): GoldPrice[] => {
  return [
    {
      name: 'Au99.99',
      price: 900.00,
      change: 0,
      changePercent: 0,
      high: 900.00,
      low: 900.00,
      open: 900.00,
      close: 900.00,
      updateTime: '数据获取失败，显示参考价',
    },
  ]
}

// 获取金价（带缓存）
export const fetchGoldPrice = async (): Promise<GoldPrice[]> => {
  // 1. 短期缓存有效直接返回
  const cached = getCachedData()
  if (cached) {
    return cached.prices
  }

  // 2. 从API获取
  const prices = await fetchGoldPriceFromApi()
  if (prices) {
    const marketData: GoldMarketData = { prices, fetchTime: Date.now() }
    setCachedData(marketData)
    return prices
  }

  // 3. API全部失败 → 使用最近一次成功的数据（价格不变，标注时间）
  const lastSuccess = getLastSuccessData()
  if (lastSuccess) {
    // 标注为缓存数据，让用户知道不是最新
    const staleData = lastSuccess.prices.map(p => ({
      ...p,
      updateTime: p.updateTime + '（缓存）',
    }))
    return staleData
  }

  // 4. 完全没有缓存 → 固定参考值（不再随机）
  return getStaticFallbackPrices()
}

// 强制刷新金价
export const refreshGoldPrice = async (): Promise<GoldPrice[]> => {
  // 清除短期缓存后重新获取
  try {
    wx.removeStorageSync(CACHE_KEY)
  } catch (e) {
    // ignore
  }

  const prices = await fetchGoldPriceFromApi()
  if (prices) {
    const marketData: GoldMarketData = { prices, fetchTime: Date.now() }
    setCachedData(marketData)
    return prices
  }

  // API失败，返回最近成功的数据
  const lastSuccess = getLastSuccessData()
  if (lastSuccess) {
    const staleData = lastSuccess.prices.map(p => ({
      ...p,
      updateTime: p.updateTime + '（缓存）',
    }))
    return staleData
  }

  return getStaticFallbackPrices()
}

// ==================== 持仓管理 ====================

const HOLDINGS_KEY = 'gold_holdings'

// 获取所有持仓
export const getHoldings = (): GoldHolding[] => {
  return wx.getStorageSync(HOLDINGS_KEY) || []
}

// 保存所有持仓
const saveHoldings = (holdings: GoldHolding[]): void => {
  wx.setStorageSync(HOLDINGS_KEY, holdings)
}

// 添加持仓
export const addHolding = (holding: GoldHolding): void => {
  const holdings = getHoldings()
  holdings.unshift(holding)
  holdings.sort((a, b) => b.createTime - a.createTime)
  saveHoldings(holdings)
}

// 更新持仓
export const updateHolding = (id: string, updates: Partial<GoldHolding>): void => {
  const holdings = getHoldings()
  const index = holdings.findIndex(h => h.id === id)
  if (index >= 0) {
    holdings[index] = { ...holdings[index], ...updates }
    saveHoldings(holdings)
  }
}

// 删除持仓
export const deleteHolding = (id: string): void => {
  const holdings = getHoldings()
  saveHoldings(holdings.filter(h => h.id !== id))
}

// 计算持仓汇总
export const calcHoldingSummary = (holdings: GoldHolding[], currentPrice: number): HoldingSummary => {
  if (holdings.length === 0 || currentPrice <= 0) {
    return {
      totalGrams: 0,
      totalCost: 0,
      totalValue: 0,
      totalProfit: 0,
      totalProfitPercent: 0,
    }
  }

  let totalGrams = 0
  let totalCost = 0

  for (const h of holdings) {
    totalGrams += h.grams
    totalCost += h.buyPrice * h.grams
  }

  const totalValue = totalGrams * currentPrice
  const totalProfit = totalValue - totalCost
  const totalProfitPercent = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0

  return {
    totalGrams: roundTo(totalGrams, 2),
    totalCost: roundTo(totalCost, 2),
    totalValue: roundTo(totalValue, 2),
    totalProfit: roundTo(totalProfit, 2),
    totalProfitPercent: roundTo(totalProfitPercent, 2),
  }
}

// 计算单条持仓的盈亏
export const calcHoldingProfit = (holding: GoldHolding, currentPrice: number): {
  cost: number
  value: number
  profit: number
  profitPercent: number
} => {
  const cost = roundTo(holding.buyPrice * holding.grams, 2)
  const value = roundTo(currentPrice * holding.grams, 2)
  const profit = roundTo(value - cost, 2)
  const profitPercent = cost > 0 ? roundTo((profit / cost) * 100, 2) : 0
  return { cost, value, profit, profitPercent }
}

// ==================== 工具函数 ====================

// 四舍五入到指定小数位
const roundTo = (num: number, decimals: number): number => {
  const factor = Math.pow(10, decimals)
  return Math.round(num * factor) / factor
}

// 格式化当前时间
const formatNow = (): string => {
  const d = new Date()
  const pad = (n: number) => n < 10 ? '0' + n : '' + n
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// 格式化日期为 YYYY-MM-DD
export const formatDateStr = (date: Date): string => {
  const pad = (n: number) => n < 10 ? '0' + n : '' + n
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// 生成唯一ID
export const generateGoldId = (): string => {
  return 'g_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// 格式化金额显示
export const formatMoney = (num: number): string => {
  if (Math.abs(num) >= 10000) {
    return (num / 10000).toFixed(2) + '万'
  }
  return num.toFixed(2)
}

// 格式化涨跌显示（带正负号）
export const formatChange = (num: number): string => {
  if (num > 0) return '+' + num.toFixed(2)
  return num.toFixed(2)
}

// 格式化涨跌幅（带百分号）
export const formatChangePercent = (num: number): string => {
  if (num > 0) return '+' + num.toFixed(2) + '%'
  return num.toFixed(2) + '%'
}
