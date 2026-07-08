// inventory.ts - 我的存量主页面
import {
  getCategories,
  addCategory,
  deleteCategory,
  getItemsByCategory,
  changeItemCount,
  deleteItem,
  getCategoryStats,
  getOverallStats,
  CategoryStats,
  InventoryItem,
} from '../../utils/inventory'

Page({
  data: {
    categoryStats: [] as CategoryStats[],
    overallStats: { categoryCount: 0, itemCount: 0, totalCount: 0 },

    // 添加分类
    showAddCategory: false,
    categoryInput: '',

    // 长按菜单
    showItemMenu: false,
    menuItemId: '',
    menuItemName: '',
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const categoryStats = getCategoryStats()
    const overallStats = getOverallStats()
    this.setData({ categoryStats, overallStats })
  },

  // ========== 分类操作 ==========

  onShowAddCategory() {
    this.setData({ showAddCategory: true, categoryInput: '' })
  },

  onHideAddCategory() {
    this.setData({ showAddCategory: false })
  },

  onCategoryInput(e: WechatMiniprogram.Input) {
    this.setData({ categoryInput: e.detail.value })
  },

  onConfirmAddCategory() {
    const name = this.data.categoryInput.trim()
    if (!name) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' })
      return
    }
    addCategory(name)
    this.setData({ showAddCategory: false, categoryInput: '' })
    this.loadData()
    wx.showToast({ title: '已添加', icon: 'success' })
  },

  onDeleteCategory(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const name = e.currentTarget.dataset.name as string
    wx.showModal({
      title: '删除分类',
      content: `确定删除「${name}」及其所有物品吗？`,
      confirmColor: '#FF6B81',
      success: (res) => {
        if (res.confirm) {
          deleteCategory(id)
          this.loadData()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      },
    })
  },

  // ========== 物品操作 ==========

  onAddItem(e: WechatMiniprogram.TouchEvent) {
    const categoryId = e.currentTarget.dataset.categoryid as string
    wx.navigateTo({ url: `/pages/inventory-edit/inventory-edit?categoryId=${categoryId}` })
  },

  onEditItem(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.navigateTo({ url: `/pages/inventory-edit/inventory-edit?id=${id}` })
  },

  // 增加数量
  onIncrement(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    changeItemCount(id, 1)
    wx.vibrateShort({ type: 'light' })
    this.loadData()
  },

  // 减少数量
  onDecrement(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    changeItemCount(id, -1)
    wx.vibrateShort({ type: 'light' })
    this.loadData()
  },

  // 长按物品显示菜单
  onItemLongpress(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const name = e.currentTarget.dataset.name as string
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.navigateTo({ url: `/pages/inventory-edit/inventory-edit?id=${id}` })
        } else if (res.tapIndex === 1) {
          wx.showModal({
            title: '删除物品',
            content: `确定删除「${name}」吗？`,
            confirmColor: '#FF6B81',
            success: (modalRes) => {
              if (modalRes.confirm) {
                deleteItem(id)
                this.loadData()
                wx.showToast({ title: '已删除', icon: 'success' })
              }
            },
          })
        }
      },
    })
  },
})
