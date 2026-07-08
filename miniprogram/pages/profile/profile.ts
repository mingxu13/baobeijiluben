// profile.ts
import { exportData, importData, getBackupSummary } from '../../utils/backup'

const STORAGE_KEY_GUIDE = 'has_shown_backup_guide'
const STORAGE_KEY_BANNER = 'backup_banner_hidden'

Component({
  data: {
    showBackup: false,
    showConfirm: false,
    showGuide: false,
    showBanner: true,
    backupMode: 'export' as 'export' | 'import',
    backupCode: '',
    importCode: '',
    backupSummary: { keyCount: 0, dataSize: '0B' },
  },
  lifetimes: {
    attached() {
      const app = getApp<IAppOption>()
      // 首次启动显示引导弹窗
      if (app.globalData.needShowBackupGuide) {
        this.setData({ showGuide: true })
        app.globalData.needShowBackupGuide = false
      }
      // 检查横幅是否已被用户手动关闭
      const bannerHidden = wx.getStorageSync(STORAGE_KEY_BANNER)
      if (bannerHidden) {
        this.setData({ showBanner: false })
      }
      this.syncTabBar(2)
    },
  },
  pageLifetimes: {
    show() {
      this.syncTabBar(2)
    },
  },
  methods: {
    onToolManage() {
      wx.navigateTo({ url: '/pages/tool-manage/tool-manage' })
    },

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

    onDataBackup() {
      const summary = getBackupSummary()
      this.setData({
        showBackup: true,
        backupMode: 'export',
        backupSummary: summary,
        backupCode: exportData(),
        importCode: '',
      })
    },

    onSwitchToExport() {
      const summary = getBackupSummary()
      this.setData({
        backupMode: 'export',
        backupSummary: summary,
        backupCode: exportData(),
      })
    },

    onSwitchToImport() {
      this.setData({ backupMode: 'import', importCode: '' })
    },

    onImportInput(e: WechatMiniprogram.TextareaInput) {
      this.setData({ importCode: e.detail.value })
    },

    onCopyBackup() {
      wx.setClipboardData({
        data: this.data.backupCode,
        success: () => {
          wx.showToast({ title: '已复制到剪贴板', icon: 'success' })
        },
      })
    },

    onPasteImport() {
      wx.getClipboardData({
        success: (res) => {
          if (res.data) {
            this.setData({ importCode: res.data })
            wx.showToast({ title: '已粘贴', icon: 'none' })
          }
        },
      })
    },

    onConfirmImport() {
      const code = this.data.importCode.trim()
      if (!code) {
        wx.showToast({ title: '请粘贴备份码', icon: 'none' })
        return
      }
      // 弹出自定义确认弹窗，不再使用 wx.showModal 避免 Skyline hit-test 残留
      this.setData({ showConfirm: true })
    },

    onCancelConfirm() {
      this.setData({ showConfirm: false })
    },

    onDoImport() {
      const code = this.data.importCode.trim()
      try {
        const count = importData(code)
        // 先关内层 confirm，再关外层 backup：保证两个 fixed mask 不在同一帧被 wx:if 销毁，
        // 规避 Skyline 合成层在同帧摘除嵌套遮罩时的 hit-test 残留问题
        this.setData({ showConfirm: false })
        this.setData({ showBackup: false })
        wx.showToast({ title: `已恢复${count}项数据`, icon: 'success' })
      } catch (e: any) {
        this.setData({ showConfirm: false })
        wx.showToast({ title: e.message || '恢复失败', icon: 'none' })
      }
    },

    onHideBackup() {
      this.setData({ showBackup: false })
    },

    // 关闭引导弹窗
    onCloseGuide() {
      this.setData({ showGuide: false })
      wx.setStorageSync(STORAGE_KEY_GUIDE, true)
    },

    // 从引导弹窗跳转到备份
    onGoBackup() {
      this.setData({ showGuide: false })
      wx.setStorageSync(STORAGE_KEY_GUIDE, true)
      this.onDataBackup()
    },

    // 点击横幅打开备份
    onBannerTap() {
      this.onDataBackup()
    },

    // 关闭横幅
    onCloseBanner() {
      this.setData({ showBanner: false })
      wx.setStorageSync(STORAGE_KEY_BANNER, true)
    },

    noop() {},
  },
})
