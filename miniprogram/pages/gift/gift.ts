// gift.ts - 人情记账本主页面
import { getContactSummaries, getGiftOverview } from '../../utils/gift'
import type { ContactSummary, GiftOverview } from '../../utils/gift'

Page({
  data: {
    overview: {} as GiftOverview,
    contacts: [] as ContactSummary[],
    searchKey: '',
    filteredContacts: [] as ContactSummary[],
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const overview = getGiftOverview()
    const contacts = getContactSummaries()
    this.setData({
      overview,
      contacts,
      filteredContacts: this.filterContacts(contacts, this.data.searchKey),
    })
  },

  // 搜索过滤
  onSearchInput(e: WechatMiniprogram.Input) {
    const searchKey = e.detail.value
    this.setData({
      searchKey,
      filteredContacts: this.filterContacts(this.data.contacts, searchKey),
    })
  },

  filterContacts(contacts: ContactSummary[], key: string): ContactSummary[] {
    if (!key) return contacts
    return contacts.filter(c => c.name.includes(key))
  },

  // 点击联系人 → 进入详情
  onContactTap(e: WechatMiniprogram.TouchEvent) {
    const name = e.currentTarget.dataset.name as string
    wx.navigateTo({
      url: `/pages/gift-detail/gift-detail?name=${encodeURIComponent(name)}`,
    })
  },

  // 添加记录
  onAddRecord() {
    wx.navigateTo({
      url: '/pages/gift-add/gift-add',
    })
  },
})
