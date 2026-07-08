// gift-detail.ts - 联系人人情详情页
import { getRecordsByContact, deleteGiftRecord } from '../../utils/gift'
import type { GiftRecord } from '../../utils/gift'

interface ReasonGroup {
  reason: string
  sendRecords: GiftRecord[]
  receiveRecords: GiftRecord[]
  totalSend: number
  totalReceive: number
  isBalanced: boolean
  balance: number
}

Page({
  data: {
    name: '',
    records: [] as GiftRecord[],
    totalSend: 0,
    totalReceive: 0,
    balance: 0,
    isBalanced: false,
    reasonGroups: [] as ReasonGroup[],
    activeTab: 'all' as 'all' | 'send' | 'receive',
    filteredRecords: [] as GiftRecord[],
  },

  onLoad(options: Record<string, string | undefined>) {
    if (options.name) {
      this.setData({ name: decodeURIComponent(options.name) })
    }
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const { name, activeTab } = this.data
    if (!name) return

    const records = getRecordsByContact(name)
    let totalSend = 0
    let totalReceive = 0

    for (const r of records) {
      if (r.direction === 'send') {
        totalSend += r.amount
      } else {
        totalReceive += r.amount
      }
    }

    const balance = totalReceive - totalSend
    const isBalanced = totalSend > 0 && totalReceive > 0 && totalSend === totalReceive

    // 按原因分组对比
    const reasonMap = new Map<string, { send: GiftRecord[]; receive: GiftRecord[] }>()
    for (const r of records) {
      if (!reasonMap.has(r.reason)) {
        reasonMap.set(r.reason, { send: [], receive: [] })
      }
      const group = reasonMap.get(r.reason)!
      if (r.direction === 'send') {
        group.send.push(r)
      } else {
        group.receive.push(r)
      }
    }

    const reasonGroups: ReasonGroup[] = []
    reasonMap.forEach((group, reason) => {
      const groupSend = group.send.reduce((sum, r) => sum + r.amount, 0)
      const groupReceive = group.receive.reduce((sum, r) => sum + r.amount, 0)
      reasonGroups.push({
        reason,
        sendRecords: group.send,
        receiveRecords: group.receive,
        totalSend: groupSend,
        totalReceive: groupReceive,
        isBalanced: groupSend > 0 && groupReceive > 0 && groupSend === groupReceive,
        balance: groupReceive - groupSend,
      })
    })

    this.setData({
      records,
      totalSend,
      totalReceive,
      balance,
      isBalanced,
      reasonGroups,
      filteredRecords: this.filterByTab(records, activeTab),
    })
  },

  // 切换 tab
  onTabChange(e: WechatMiniprogram.TouchEvent) {
    const tab = e.currentTarget.dataset.tab as 'all' | 'send' | 'receive'
    this.setData({
      activeTab: tab,
      filteredRecords: this.filterByTab(this.data.records, tab),
    })
  },

  filterByTab(records: GiftRecord[], tab: string): GiftRecord[] {
    if (tab === 'all') return records
    return records.filter(r => r.direction === tab)
  },

  // 添加送出记录
  onAddSend() {
    wx.navigateTo({
      url: `/pages/gift-add/gift-add?name=${encodeURIComponent(this.data.name)}&direction=send`,
    })
  },

  // 添加收到记录
  onAddReceive() {
    wx.navigateTo({
      url: `/pages/gift-add/gift-add?name=${encodeURIComponent(this.data.name)}&direction=receive`,
    })
  },

  // 编辑记录
  onEditRecord(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.navigateTo({
      url: `/pages/gift-add/gift-add?id=${id}`,
    })
  },

  // 删除记录
  onDeleteRecord(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条记录吗？',
      confirmColor: '#FF6B8A',
      success: (res) => {
        if (res.confirm) {
          deleteGiftRecord(id)
          this.loadData()
          wx.showToast({ title: '已删除', icon: 'success' })

          // 如果删完了，返回上一页
          if (this.data.records.length <= 1) {
            setTimeout(() => wx.navigateBack(), 500)
          }
        }
      },
    })
  },
})
