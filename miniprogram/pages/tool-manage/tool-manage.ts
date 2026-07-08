// tool-manage.ts - 工具箱管理
import { ALL_TOOLS, isToolVisible, setToolVisible, ToolDef } from '../../utils/tool-config'

interface ToolRow extends ToolDef {
  visible: boolean
}

Page({
  data: {
    tools: [] as ToolRow[],
  },

  onShow() {
    this.loadTools()
  },

  loadTools() {
    const tools: ToolRow[] = ALL_TOOLS.map(t => ({
      ...t,
      visible: isToolVisible(t.id),
    }))
    this.setData({ tools })
  },

  onToggle(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const idx = this.data.tools.findIndex(t => t.id === id)
    if (idx === -1) return
    const newVal = !this.data.tools[idx].visible
    setToolVisible(id, newVal)
    this.setData({ [`tools[${idx}].visible`]: newVal })
    wx.showToast({
      title: newVal ? '已显示' : '已隐藏',
      icon: 'none',
      duration: 1000,
    })
  },
})
