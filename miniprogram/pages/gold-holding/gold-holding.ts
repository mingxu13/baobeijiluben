// gold-holding.ts
import {
  getHoldings,
  addHolding,
  updateHolding,
  generateGoldId,
  formatDateStr,
  GoldHolding,
} from '../../utils/gold'

const GOLD_TYPES = ['Au99.99', 'Au100g', 'Au(T+D)', '金条', '金饰', '其他']

Page({
  data: {
    isEdit: false,
    editId: '',

    // 表单
    goldTypes: GOLD_TYPES,
    typeIndex: 0,
    buyPrice: '',
    grams: '',
    buyDate: '',
    note: '',

    // 预览计算
    previewCost: '',
    previewPrice: '',
    previewGrams: '',

    // 快捷克数
    quickGrams: ['1', '5', '10', '20', '50', '100'],
  },

  onLoad(options: Record<string, string>) {
    // 默认日期为今天
    this.setData({ buyDate: formatDateStr(new Date()) })

    if (options.id) {
      this.setData({ isEdit: true, editId: options.id })
      this.loadHolding(options.id)
    }
  },

  // 加载持仓数据（编辑模式）
  loadHolding(id: string) {
    const holdings = getHoldings()
    const holding = holdings.find(h => h.id === id)
    if (!holding) {
      wx.showToast({ title: '记录不存在', icon: 'none' })
      wx.navigateBack()
      return
    }

    const typeIndex = GOLD_TYPES.indexOf(holding.name)
    this.setData({
      typeIndex: typeIndex >= 0 ? typeIndex : GOLD_TYPES.length - 1,
      buyPrice: holding.buyPrice.toString(),
      grams: holding.grams.toString(),
      buyDate: holding.buyDate,
      note: holding.note,
    })
    this.updatePreview()
  },

  // 更新预览数据
  updatePreview() {
    const price = parseFloat(this.data.buyPrice) || 0
    const grams = parseFloat(this.data.grams) || 0
    this.setData({
      previewCost: (price * grams).toFixed(2),
      previewPrice: price.toFixed(2),
      previewGrams: grams.toFixed(2),
    })
  },

  // 品种选择
  onTypeChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ typeIndex: Number(e.detail.value) })
  },

  // 买入价格输入
  onPriceInput(e: WechatMiniprogram.Input) {
    this.setData({ buyPrice: e.detail.value })
    this.updatePreview()
  },

  // 克数输入
  onGramsInput(e: WechatMiniprogram.Input) {
    this.setData({ grams: e.detail.value })
    this.updatePreview()
  },

  // 快捷克数
  onQuickGrams(e: WechatMiniprogram.TouchEvent) {
    const value = e.currentTarget.dataset.value as string
    this.setData({ grams: value })
    this.updatePreview()
  },

  // 日期选择
  onDateChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ buyDate: e.detail.value as string })
  },

  // 备注输入
  onNoteInput(e: WechatMiniprogram.Input) {
    this.setData({ note: e.detail.value })
  },

  // 保存
  onSave() {
    const { typeIndex, buyPrice, grams, buyDate, note, isEdit, editId } = this.data

    if (!buyPrice || parseFloat(buyPrice) <= 0) {
      wx.showToast({ title: '请输入买入价格', icon: 'none' })
      return
    }
    if (!grams || parseFloat(grams) <= 0) {
      wx.showToast({ title: '请输入持有克数', icon: 'none' })
      return
    }
    if (!buyDate) {
      wx.showToast({ title: '请选择买入日期', icon: 'none' })
      return
    }

    if (isEdit) {
      updateHolding(editId, {
        name: GOLD_TYPES[typeIndex],
        buyPrice: parseFloat(buyPrice),
        grams: parseFloat(grams),
        buyDate,
        note,
      })
      wx.showToast({ title: '已更新', icon: 'success' })
    } else {
      const holding: GoldHolding = {
        id: generateGoldId(),
        name: GOLD_TYPES[typeIndex],
        buyPrice: parseFloat(buyPrice),
        grams: parseFloat(grams),
        buyDate,
        note,
        createTime: Date.now(),
      }
      addHolding(holding)
      wx.showToast({ title: '已添加', icon: 'success' })
    }

    setTimeout(() => wx.navigateBack(), 800)
  },
})
