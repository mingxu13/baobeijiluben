// inventory-edit.ts - 添加/编辑物品
import {
  getItems,
  addItem,
  updateItem,
  CARD_COLORS,
  InventoryItem,
} from '../../utils/inventory'

Page({
  data: {
    isEdit: false,
    itemId: '',
    categoryId: '',
    name: '',
    count: 1,
    remark: '',
    selectedColor: CARD_COLORS[0],
    colors: CARD_COLORS,
  },

  onLoad(options: Record<string, string>) {
    if (options.id) {
      // 编辑模式
      const items = getItems()
      const item = items.find(i => i.id === options.id)
      if (item) {
        this.setData({
          isEdit: true,
          itemId: item.id,
          categoryId: item.categoryId,
          name: item.name,
          count: item.count,
          remark: item.remark || '',
          selectedColor: item.color,
        })
      }
    } else if (options.categoryId) {
      // 新增模式
      const items = getItems()
      this.setData({
        categoryId: options.categoryId,
        selectedColor: CARD_COLORS[items.length % CARD_COLORS.length],
      })
    }
  },

  onNameInput(e: WechatMiniprogram.Input) {
    this.setData({ name: e.detail.value })
  },

  onCountInput(e: WechatMiniprogram.Input) {
    const val = parseInt(e.detail.value, 10)
    this.setData({ count: isNaN(val) ? 0 : Math.max(0, val) })
  },

  onIncrement() {
    this.setData({ count: this.data.count + 1 })
  },

  onDecrement() {
    this.setData({ count: Math.max(0, this.data.count - 1) })
  },

  onSelectColor(e: WechatMiniprogram.TouchEvent) {
    const color = e.currentTarget.dataset.color as string
    this.setData({ selectedColor: color })
  },

  onRemarkInput(e: WechatMiniprogram.Input) {
    this.setData({ remark: e.detail.value })
  },

  onSave() {
    const { isEdit, itemId, categoryId, name, count, remark, selectedColor } = this.data

    if (!name.trim()) {
      wx.showToast({ title: '请输入物品名称', icon: 'none' })
      return
    }

    if (isEdit) {
      updateItem(itemId, { name: name.trim(), count, color: selectedColor, remark: remark.trim() })
      wx.showToast({ title: '已更新', icon: 'success' })
    } else {
      addItem(name.trim(), count, categoryId, selectedColor, remark.trim())
      wx.showToast({ title: '已添加', icon: 'success' })
    }

    setTimeout(() => { wx.navigateBack() }, 800)
  },
})
