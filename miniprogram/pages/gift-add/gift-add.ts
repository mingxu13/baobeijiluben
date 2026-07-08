// gift-add.ts - 添加/编辑人情记录
import { addGiftRecord, updateGiftRecord, getGiftRecords, getAllContactNames, GIFT_REASONS } from '../../utils/gift'
import type { GiftRecord } from '../../utils/gift'
import { formatDate } from '../../utils/util'

Page({
  data: {
    isEdit: false,
    editId: '',
    contactName: '',
    direction: 'send' as 'send' | 'receive',
    amount: '',
    reasonIndex: -1,
    reasons: GIFT_REASONS as unknown as string[],
    customReason: '',
    note: '',
    date: formatDate(new Date()),
    existingContacts: [] as string[],
    showContactPicker: false,
  },

  onLoad(options: Record<string, string | undefined>) {
    const existingContacts = getAllContactNames()
    this.setData({ existingContacts })

    // 编辑模式
    if (options.id) {
      const records = getGiftRecords()
      const record = records.find(r => r.id === options.id)
      if (record) {
        const reasonIdx = GIFT_REASONS.indexOf(record.reason as any)
        this.setData({
          isEdit: true,
          editId: record.id,
          contactName: record.contactName,
          direction: record.direction,
          amount: String(record.amount),
          reasonIndex: reasonIdx >= 0 ? reasonIdx : GIFT_REASONS.length - 1,
          customReason: reasonIdx < 0 ? record.reason : '',
          note: record.note,
          date: record.date,
        })
      }
    }

    // 预填联系人
    if (options.name) {
      this.setData({ contactName: decodeURIComponent(options.name) })
    }

    // 预填方向
    if (options.direction) {
      this.setData({ direction: options.direction as 'send' | 'receive' })
    }
  },

  // 联系人输入
  onContactInput(e: WechatMiniprogram.Input) {
    const value = e.detail.value
    this.setData({
      contactName: value,
      showContactPicker: value.length > 0 && this.data.existingContacts.some(n => n.includes(value) && n !== value),
    })
  },

  onContactFocus() {
    if (this.data.existingContacts.length > 0 && !this.data.contactName) {
      this.setData({ showContactPicker: true })
    }
  },

  onContactBlur() {
    // 延迟关闭以允许点击选项
    setTimeout(() => {
      this.setData({ showContactPicker: false })
    }, 200)
  },

  // 选择已有联系人
  onSelectContact(e: WechatMiniprogram.TouchEvent) {
    const name = e.currentTarget.dataset.name as string
    this.setData({
      contactName: name,
      showContactPicker: false,
    })
  },

  // 切换方向
  onDirectionChange(e: WechatMiniprogram.TouchEvent) {
    const direction = e.currentTarget.dataset.direction as 'send' | 'receive'
    this.setData({ direction })
  },

  // 金额输入
  onAmountInput(e: WechatMiniprogram.Input) {
    this.setData({ amount: e.detail.value })
  },

  // 快捷金额
  onQuickAmount(e: WechatMiniprogram.TouchEvent) {
    const value = e.currentTarget.dataset.value as string
    this.setData({ amount: value })
  },

  // 原因选择
  onReasonChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ reasonIndex: Number(e.detail.value) })
  },

  // 自定义原因输入
  onCustomReasonInput(e: WechatMiniprogram.Input) {
    this.setData({ customReason: e.detail.value })
  },

  // 备注输入
  onNoteInput(e: WechatMiniprogram.Input) {
    this.setData({ note: e.detail.value })
  },

  // 日期选择
  onDateChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ date: e.detail.value as string })
  },

  // 保存记录
  onSave() {
    const { contactName, direction, amount, reasonIndex, customReason, note, date, isEdit, editId } = this.data

    // 验证
    if (!contactName.trim()) {
      wx.showToast({ title: '请输入联系人姓名', icon: 'none' })
      return
    }
    if (!amount || Number(amount) <= 0) {
      wx.showToast({ title: '请输入正确的金额', icon: 'none' })
      return
    }
    if (reasonIndex < 0) {
      wx.showToast({ title: '请选择送礼原因', icon: 'none' })
      return
    }

    const reasons = GIFT_REASONS
    let reason = reasons[reasonIndex]
    if (reason === '其他' && customReason.trim()) {
      reason = customReason.trim()
    }

    if (isEdit) {
      updateGiftRecord(editId, {
        contactName: contactName.trim(),
        direction,
        amount: Number(amount),
        reason,
        note: note.trim(),
        date,
      })
      wx.showToast({ title: '修改成功', icon: 'success' })
    } else {
      addGiftRecord({
        contactName: contactName.trim(),
        direction,
        amount: Number(amount),
        reason,
        note: note.trim(),
        date,
      })
      wx.showToast({ title: '添加成功', icon: 'success' })
    }

    setTimeout(() => {
      wx.navigateBack()
    }, 1000)
  },
})
