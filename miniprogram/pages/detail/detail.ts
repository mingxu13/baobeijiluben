// detail.ts
import { getRecords, deleteRecord, updateRecord, friendlyDate, BabyRecord, formatDuration } from '../../utils/util'

Component({
  data: {
    record: null as BabyRecord | null,
    videoSrc: '',  // 单独管理视频源路径
    displayDate: '',
    durationText: '',
    found: false,
    editing: false,
    editStory: '',
  },
  methods: {
    onLoad(options: Record<string, string>) {
      const id = options.id
      if (!id) return

      const records = getRecords()
      const record = records.find(r => r.id === id)
      if (record) {
        // 检查视频文件是否存在
        let videoSrc = record.videoPath || ''
        if (record.mediaType === 'video' && videoSrc) {
          try {
            const fs = wx.getFileSystemManager()
            fs.accessSync(videoSrc)
            console.log('[detail] 视频文件存在:', videoSrc)
          } catch (e) {
            console.warn('[detail] 视频文件不存在，尝试使用原路径:', videoSrc)
            // 文件不存在时仍然设置路径，让 video 组件尝试加载
          }
        }

        this.setData({
          record,
          videoSrc,
          displayDate: `${friendlyDate(record.recordDate)} ${record.recordTime}`,
          durationText: record.duration ? formatDuration(record.duration) : '',
          found: true,
        })
      }
    },

    // 视频播放出错
    onVideoError(e: any) {
      console.error('[detail] 视频播放错误:', e.detail)
      wx.showToast({ title: '视频加载失败', icon: 'none' })
    },

    // 预览大图（仅图片类型）
    previewImage() {
      const record = this.data.record
      if (!record || record.mediaType === 'video') return
      wx.previewImage({
        current: record.imagePath,
        urls: [record.imagePath],
      })
    },

    // 进入编辑模式
    onEditStory() {
      const record = this.data.record
      if (!record) return
      this.setData({
        editing: true,
        editStory: record.story || '',
      })
    },

    // 编辑中内容变化
    onStoryInput(e: WechatMiniprogram.Input) {
      this.setData({ editStory: e.detail.value })
    },

    // 取消编辑
    onCancelEdit() {
      this.setData({ editing: false, editStory: '' })
    },

    // 保存编辑
    onSaveEdit() {
      const record = this.data.record
      if (!record) return

      const newStory = this.data.editStory.trim()
      updateRecord(record.id, { story: newStory })

      // 更新页面数据
      this.setData({
        'record.story': newStory,
        editing: false,
        editStory: '',
      })
      wx.showToast({ title: '已保存', icon: 'success' })
    },

    // 删除记录
    onDelete() {
      wx.showModal({
        title: '确认删除',
        content: '删除后无法恢复，确定要删除这条记录吗？',
        confirmColor: '#FF8BA7',
        success: (res) => {
          if (res.confirm && this.data.record) {
            deleteRecord(this.data.record.id)
            wx.showToast({ title: '已删除', icon: 'success' })
            setTimeout(() => {
              wx.navigateBack()
            }, 1000)
          }
        },
      })
    },

    // 保存到相册（图片或视频）
    saveToAlbum() {
      const record = this.data.record
      if (!record) return

      if (record.mediaType === 'video' && record.videoPath) {
        wx.saveVideoToPhotosAlbum({
          filePath: record.videoPath,
          success: () => {
            wx.showToast({ title: '视频已保存到相册', icon: 'success' })
          },
          fail: () => {
            wx.showToast({ title: '保存失败', icon: 'none' })
          },
        })
      } else {
        wx.saveImageToPhotosAlbum({
          filePath: record.imagePath,
          success: () => {
            wx.showToast({ title: '已保存到相册', icon: 'success' })
          },
          fail: () => {
            wx.showToast({ title: '保存失败', icon: 'none' })
          },
        })
      }
    },
  },
})
