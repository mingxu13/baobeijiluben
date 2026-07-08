// app.ts
App<IAppOption>({
  globalData: {
    needShowBackupGuide: false,
  },
  onLaunch() {
    // 初始化记录存储
    const records = wx.getStorageSync('baby_records')
    if (!records) {
      wx.setStorageSync('baby_records', [])
    }

    // 首次启动或版本升级后显示数据备份引导
    const hasShownGuide = wx.getStorageSync('has_shown_backup_guide')
    if (!hasShownGuide) {
      this.globalData.needShowBackupGuide = true
    }
  },
})
