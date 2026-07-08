// medicine-edit.ts - 添加/编辑药品
import {
  getMedicineById,
  addMedicine,
  updateMedicine,
  MEDICINE_ICONS,
  FREQUENCY_OPTIONS,
  TIME_OPTIONS,
  formatDate,
} from '../../utils/medicine'
import { requestSubscribe, isTemplateConfigured } from '../../utils/subscribe'

Page({
  data: {
    isEdit: false,
    editId: '',

    // 表单数据
    name: '',
    dosage: '',
    frequency: 1,
    times: ['08:00'] as string[],
    startDate: '',
    endDate: '',
    icon: '💊',
    note: '',
    enabled: true,

    // 选项
    icons: MEDICINE_ICONS,
    frequencyOptions: FREQUENCY_OPTIONS,
    frequencyIndex: 0,
    timeOptions: TIME_OPTIONS,

    // 弹窗控制
    showIconPicker: false,
    showTimePicker: false,
    editingTimeIndex: -1,  // 当前编辑的时间索引，-1表示新增
  },

  onLoad(options: Record<string, string>) {
    const today = formatDate(new Date())
    this.setData({ startDate: today })

    if (options.id) {
      const med = getMedicineById(options.id)
      if (med) {
        const freqIdx = FREQUENCY_OPTIONS.findIndex(o => o.value === med.frequency)
        this.setData({
          isEdit: true,
          editId: options.id,
          name: med.name,
          dosage: med.dosage,
          frequency: med.frequency,
          times: med.times,
          startDate: med.startDate,
          endDate: med.endDate,
          icon: med.icon,
          note: med.note,
          enabled: med.enabled,
          frequencyIndex: freqIdx >= 0 ? freqIdx : 0,
        })
      }
    }
  },

  // 输入处理
  onNameInput(e: WechatMiniprogram.Input) {
    this.setData({ name: e.detail.value })
  },

  onDosageInput(e: WechatMiniprogram.Input) {
    this.setData({ dosage: e.detail.value })
  },

  onNoteInput(e: WechatMiniprogram.Input) {
    this.setData({ note: e.detail.value })
  },

  // 频率选择
  onFrequencyChange(e: WechatMiniprogram.PickerChange) {
    const index = Number(e.detail.value)
    this.setData({
      frequencyIndex: index,
      frequency: FREQUENCY_OPTIONS[index].value,
    })
  },

  // 开始日期
  onStartDateChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ startDate: e.detail.value as string })
  },

  // 结束日期
  onEndDateChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ endDate: e.detail.value as string })
  },

  onClearEndDate() {
    this.setData({ endDate: '' })
  },

  // 图标选择
  onShowIconPicker() {
    this.setData({ showIconPicker: true })
  },

  onHideIconPicker() {
    this.setData({ showIconPicker: false })
  },

  onSelectIcon(e: WechatMiniprogram.TouchEvent) {
    const icon = e.currentTarget.dataset.icon as string
    this.setData({ icon, showIconPicker: false })
  },

  // 时间管理
  onAddTime() {
    const { times } = this.data
    if (times.length >= 6) {
      wx.showToast({ title: '最多添加6个时间', icon: 'none' })
      return
    }
    this.setData({
      showTimePicker: true,
      editingTimeIndex: -1,
    })
  },

  onEditTime(e: WechatMiniprogram.TouchEvent) {
    const index = e.currentTarget.dataset.index as number
    this.setData({
      showTimePicker: true,
      editingTimeIndex: index,
    })
  },

  onDeleteTime(e: WechatMiniprogram.TouchEvent) {
    const index = e.currentTarget.dataset.index as number
    const { times } = this.data
    if (times.length <= 1) {
      wx.showToast({ title: '至少保留一个时间', icon: 'none' })
      return
    }
    times.splice(index, 1)
    this.setData({ times })
  },

  onHideTimePicker() {
    this.setData({ showTimePicker: false })
  },

  onSelectTime(e: WechatMiniprogram.TouchEvent) {
    const time = e.currentTarget.dataset.time as string
    const { times, editingTimeIndex } = this.data

    if (editingTimeIndex >= 0) {
      // 编辑已有时间
      times[editingTimeIndex] = time
    } else {
      // 新增时间
      if (times.includes(time)) {
        wx.showToast({ title: '该时间已存在', icon: 'none' })
        return
      }
      times.push(time)
    }

    // 排序
    times.sort()
    this.setData({ times, showTimePicker: false })
  },

  onTimePickerChange(e: WechatMiniprogram.PickerChange) {
    const time = e.detail.value as string
    const { times, editingTimeIndex } = this.data

    if (editingTimeIndex >= 0) {
      times[editingTimeIndex] = time
    } else {
      if (times.includes(time)) {
        wx.showToast({ title: '该时间已存在', icon: 'none' })
        return
      }
      times.push(time)
    }

    times.sort()
    this.setData({ times, showTimePicker: false })
  },

  // 启用/停用
  onToggleEnabled() {
    this.setData({ enabled: !this.data.enabled })
  },

  // 保存
  onSave() {
    const { name, dosage, frequency, times, startDate, endDate, icon, note, enabled, isEdit, editId } = this.data

    if (!name.trim()) {
      wx.showToast({ title: '请输入药品名称', icon: 'none' })
      return
    }
    if (!dosage.trim()) {
      wx.showToast({ title: '请输入用量', icon: 'none' })
      return
    }
    if (times.length === 0) {
      wx.showToast({ title: '请添加服用时间', icon: 'none' })
      return
    }

    if (isEdit) {
      updateMedicine(editId, {
        name: name.trim(),
        dosage: dosage.trim(),
        frequency,
        times,
        startDate,
        endDate,
        icon,
        note: note.trim(),
        enabled,
      })
      wx.showToast({ title: '已更新', icon: 'success' })
    } else {
      addMedicine({
        name: name.trim(),
        dosage: dosage.trim(),
        frequency,
        times,
        startDate,
        endDate,
        icon,
        note: note.trim(),
        enabled,
      })
      wx.showToast({ title: '已添加', icon: 'success' })
    }

    // 保存成功后，引导用户订阅服药提醒通知
    if (isTemplateConfigured()) {
      setTimeout(() => {
        requestSubscribe().then((count) => {
          if (count > 0) {
            wx.showToast({ title: '已开启提醒 🔔', icon: 'none', duration: 1500 })
          }
          setTimeout(() => { wx.navigateBack() }, 600)
        })
      }, 800)
    } else {
      setTimeout(() => {
        wx.navigateBack()
      }, 800)
    }
  },
})
