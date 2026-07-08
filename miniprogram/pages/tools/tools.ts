// tools.ts
import { getVisibleTools, ALL_TOOLS, hasManaged, ToolDef } from '../../utils/tool-config'

Component({
  data: {
    toolList: [] as ToolDef[],
    allVisible: false,
    managed: false,
  },
  lifetimes: {
    attached() {
      this.loadTools()
    },
  },
  pageLifetimes: {
    show() {
      this.loadTools()
    },
  },
  methods: {
    loadTools() {
      const toolList = getVisibleTools()
      this.setData({
        toolList,
        allVisible: toolList.length >= ALL_TOOLS.length,
        managed: hasManaged(),
      })
    },
    onToolTap(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string
      const tool = this.data.toolList.find((t: ToolDef) => t.id === id)
      if (tool) {
        wx.navigateTo({ url: tool.url })
      }
    },
  },
})
