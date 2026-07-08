// gold.ts
import {
  fetchGoldPrice,
  refreshGoldPrice,
  getHoldings,
  deleteHolding,
  calcHoldingSummary,
  calcHoldingProfit,
  formatMoney,
  formatChange,
  formatChangePercent,
  GoldPrice,
  GoldHolding,
} from '../../utils/gold'

interface HoldingDisplay extends GoldHolding {
  cost: number
  value: number
  profit: number
  profitPercent: number
  profitStr: string
  profitPercentStr: string
  profitClass: string
}

Page({
  data: {
    // 金价数据
    prices: [] as GoldPrice[],
    mainPrice: null as GoldPrice | null,
    mainPriceStr: '---',
    mainChangeStr: '--',
    mainChangePercentStr: '--',
    mainChangeClass: 'flat',
    updateTimeStr: '',
    loading: true,
    refreshing: false,

    // 持仓数据
    holdings: [] as HoldingDisplay[],
    hasHoldings: false,
    totalGramsStr: '0',
    totalCostStr: '0',
    totalValueStr: '0',
    totalProfitStr: '0',
    totalProfitPercentStr: '0%',
    profitClass: 'flat',

    // 显示隐藏资产
    showAssets: true,

    // 当前tab
    activeTab: 0,
  },

  onLoad() {
    this.loadGoldPrice()
  },

  onShow() {
    // 每次显示时刷新持仓
    this.loadHoldings()
  },

  // 加载金价
  async loadGoldPrice() {
    this.setData({ loading: true })
    try {
      const prices = await fetchGoldPrice()
      this.updatePriceDisplay(prices)
    } catch (e) {
      wx.showToast({ title: '获取金价失败', icon: 'none' })
    }
    this.setData({ loading: false })
  },

  // 下拉刷新
  async onRefresh() {
    if (this.data.refreshing) return
    this.setData({ refreshing: true })
    try {
      const prices = await refreshGoldPrice()
      this.updatePriceDisplay(prices)
      this.loadHoldings()
      wx.showToast({ title: '已更新', icon: 'success', duration: 1000 })
    } catch (e) {
      wx.showToast({ title: '刷新失败', icon: 'none' })
    }
    this.setData({ refreshing: false })
  },

  // 更新金价显示
  updatePriceDisplay(prices: GoldPrice[]) {
    if (!prices || prices.length === 0) return

    const mainPrice = prices[0]
    const changeClass = mainPrice.change > 0 ? 'up' : mainPrice.change < 0 ? 'down' : 'flat'

    this.setData({
      prices,
      mainPrice,
      mainPriceStr: mainPrice.price.toFixed(2),
      mainChangeStr: formatChange(mainPrice.change),
      mainChangePercentStr: formatChangePercent(mainPrice.changePercent),
      mainChangeClass: changeClass,
      updateTimeStr: mainPrice.updateTime,
    })

    // 有持仓时重新计算盈亏
    if (this.data.hasHoldings) {
      this.loadHoldings()
    }
  },

  // 加载持仓
  loadHoldings() {
    const holdings = getHoldings()
    const currentPrice = this.data.mainPrice ? this.data.mainPrice.price : 0

    const holdingDisplays: HoldingDisplay[] = holdings.map(h => {
      const { cost, value, profit, profitPercent } = calcHoldingProfit(h, currentPrice)
      const profitClass = profit > 0 ? 'up' : profit < 0 ? 'down' : 'flat'
      return {
        ...h,
        cost,
        value,
        profit,
        profitPercent,
        profitStr: formatChange(profit),
        profitPercentStr: formatChangePercent(profitPercent),
        profitClass,
      }
    })

    const summary = calcHoldingSummary(holdings, currentPrice)
    const profitClass = summary.totalProfit > 0 ? 'up' : summary.totalProfit < 0 ? 'down' : 'flat'

    this.setData({
      holdings: holdingDisplays,
      hasHoldings: holdings.length > 0,
      totalGramsStr: summary.totalGrams.toFixed(2),
      totalCostStr: formatMoney(summary.totalCost),
      totalValueStr: formatMoney(summary.totalValue),
      totalProfitStr: formatChange(summary.totalProfit),
      totalProfitPercentStr: formatChangePercent(summary.totalProfitPercent),
      profitClass,
    })
  },

  // 切换资产显隐
  toggleAssets() {
    this.setData({ showAssets: !this.data.showAssets })
  },

  // 切换tab
  onTabChange(e: WechatMiniprogram.TouchEvent) {
    const index = e.currentTarget.dataset.index as number
    this.setData({ activeTab: index })
  },

  // 添加持仓
  onAddHolding() {
    wx.navigateTo({ url: '/pages/gold-holding/gold-holding' })
  },

  // 编辑持仓
  onEditHolding(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.navigateTo({ url: `/pages/gold-holding/gold-holding?id=${id}` })
  },

  // 删除持仓
  onDeleteHolding(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.showModal({
      title: '确认删除',
      content: '确定删除这条持仓记录吗？',
      confirmColor: '#FF6B81',
      success: (res) => {
        if (res.confirm) {
          deleteHolding(id)
          this.loadHoldings()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      },
    })
  },
})
