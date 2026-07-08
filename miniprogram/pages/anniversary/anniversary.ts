// anniversary.ts - 纪念日列表页
import {
  getAnniversaries,
  deleteAnniversary,
  calcDaysLeft,
  calcDaysPassed,
  calcYears,
  formatDateFriendly,
  Anniversary,
} from '../../utils/anniversary'

interface AnnDisplayItem extends Anniversary {
  daysLeft: number
  daysPassed: number
  years: number
  dateStr: string
}

Page({
  data: {
    list: [] as AnnDisplayItem[],
    nearestItem: null as AnnDisplayItem | null,
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const items = getAnniversaries()
    const displayList: AnnDisplayItem[] = items.map(item => {
      const daysLeft = calcDaysLeft(item.date, item.repeat)
      const daysPassed = calcDaysPassed(item.date)
      const years = calcYears(item.date)
      return {
        ...item,
        daysLeft,
        daysPassed,
        years,
        dateStr: formatDateFriendly(item.date),
      }
    })

    // 按距离今天最近排序（未来的在前，已过的在后）
    displayList.sort((a, b) => {
      // 今天的排最前
      if (a.daysLeft === 0) return -1
      if (b.daysLeft === 0) return 1
      // 未来的按天数升序
      if (a.daysLeft > 0 && b.daysLeft > 0) return a.daysLeft - b.daysLeft
      // 未来的排在已过的前面
      if (a.daysLeft > 0) return -1
      if (b.daysLeft > 0) return 1
      // 已过的按天数升序（最近过去的在前）
      return a.daysPassed - b.daysPassed
    })

    // 最近的纪念日（未来最近的 or 今天的）
    const nearest = displayList.find(item => item.daysLeft >= 0) || displayList[0] || null

    this.setData({
      list: displayList,
      nearestItem: nearest,
    })
  },

  onAdd() {
    wx.navigateTo({ url: '/pages/anniversary-edit/anniversary-edit' })
  },

  onEditItem(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.navigateTo({ url: `/pages/anniversary-edit/anniversary-edit?id=${id}` })
  },

  onDeleteItem(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.showModal({
      title: '确认删除',
      content: '确定删除这个纪念日吗？',
      confirmColor: '#FF6B81',
      success: (res) => {
        if (res.confirm) {
          deleteAnniversary(id)
          this.loadData()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      },
    })
  },
})
