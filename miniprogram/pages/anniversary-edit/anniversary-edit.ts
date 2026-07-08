// anniversary-edit.ts - 添加/编辑纪念日
import {
  getAnniversaries,
  addAnniversary,
  updateAnniversary,
  deleteAnniversary,
  ICON_LIST,
} from '../../utils/anniversary'

Page({
  data: {
    isEdit: false,
    editId: '',
    icon: '❤️',
    title: '',
    date: '',
    repeat: 'yearly' as 'none' | 'yearly',
    note: '',
    iconList: ICON_LIST,
  },

  onLoad(options: Record<string, string>) {
    if (options.id) {
      this.loadItem(options.id)
    }
  },

  loadItem(id: string) {
    const list = getAnniversaries()
    const item = list.find(i => i.id === id)
    if (item) {
      this.setData({
        isEdit: true,
        editId: id,
        icon: item.icon,
        title: item.title,
        date: item.date,
        repeat: item.repeat,
        note: item.note,
      })
    }
  },

  onPickIcon(e: WechatMiniprogram.TouchEvent) {
    this.setData({ icon: e.currentTarget.dataset.icon as string })
  },

  onTitleInput(e: WechatMiniprogram.Input) {
    this.setData({ title: e.detail.value })
  },

  onDateChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ date: e.detail.value as string })
  },

  onToggleRepeat() {
    this.setData({
      repeat: this.data.repeat === 'yearly' ? 'none' : 'yearly',
    })
  },

  onNoteInput(e: WechatMiniprogram.Input) {
    this.setData({ note: e.detail.value })
  },

  onSave() {
    const { title, date, icon, repeat, note, isEdit, editId } = this.data

    if (!title.trim()) {
      wx.showToast({ title: '请输入名称', icon: 'none' })
      return
    }
    if (!date) {
      wx.showToast({ title: '请选择日期', icon: 'none' })
      return
    }

    if (isEdit) {
      updateAnniversary(editId, { title: title.trim(), date, icon, repeat, note: note.trim() })
      wx.showToast({ title: '已更新', icon: 'success' })
    } else {
      addAnniversary({ title: title.trim(), date, icon, repeat, note: note.trim() })
      wx.showToast({ title: '已添加', icon: 'success' })
    }

    setTimeout(() => wx.navigateBack(), 800)
  },

  onDelete() {
    wx.showModal({
      title: '确认删除',
      content: '确定删除这个纪念日吗？',
      confirmColor: '#FF6B81',
      success: (res) => {
        if (res.confirm) {
          deleteAnniversary(this.data.editId)
          wx.showToast({ title: '已删除', icon: 'success' })
          setTimeout(() => wx.navigateBack(), 800)
        }
      },
    })
  },
})
