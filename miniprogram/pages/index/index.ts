// index.ts
import { getRecords, groupRecordsByDate, GroupedRecords } from '../../utils/util'

Component({
  data: {
    groups: [] as GroupedRecords[],
    isEmpty: true,
  },
  lifetimes: {
    attached() {
      this.loadRecords()
    },
  },
  // 页面级生命周期
  pageLifetimes: {
    show() {
      this.loadRecords()
      this.syncTabBar(0)
    },
  },
  methods: {
    // 同步自定义 tabBar 高亮态（Skyline 下 getTabBar 为异步回调形式）
    syncTabBar(selected: number) {
      const inst = this as any
      if (typeof inst.getTabBar === 'function') {
        inst.getTabBar((tabBar: any) => {
          if (tabBar) {
            tabBar.setData({ selected })
          }
        })
      }
    },

    loadRecords() {
      const records = getRecords()
      const groups = groupRecordsByDate(records)
      this.setData({
        groups,
        isEmpty: records.length === 0,
      })
    },

    // 跳转到添加记录页
    goToAdd() {
      wx.navigateTo({ url: '/pages/add/add' })
    },

    // 跳转到记录详情页
    goToDetail(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string
      wx.navigateTo({ url: `/pages/detail/detail?id=${id}` })
    },

    // 预览图片
    previewImage(e: WechatMiniprogram.TouchEvent) {
      const src = e.currentTarget.dataset.src as string
      const records = getRecords()
      const urls = records.map(r => r.imagePath)
      wx.previewImage({ current: src, urls })
    },
  },
})
