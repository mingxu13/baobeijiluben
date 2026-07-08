// add.ts
import { formatDate, formatTime, generateId, addRecord, MediaType, formatDuration } from '../../utils/util'

Component({
  data: {
    mediaType: 'image' as MediaType,
    imagePath: '',      // 图片路径 或 视频封面路径
    videoPath: '',      // 视频路径
    duration: 0,        // 视频时长（秒）
    durationText: '',   // 视频时长文本
    story: '',
    recordDate: '',
    recordTime: '',
    hasMedia: false,
  },
  lifetimes: {
    attached() {
      const now = new Date()
      this.setData({
        recordDate: formatDate(now),
        recordTime: formatTime(now),
      })
    },
  },
  methods: {
    // 选择照片
    chooseImage() {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed'],
        success: (res) => {
          const tempFilePath = res.tempFiles[0].tempFilePath
          this._saveMediaFile(tempFilePath, 'jpg', (savedPath: string) => {
            this.setData({
              mediaType: 'image',
              imagePath: savedPath,
              videoPath: '',
              duration: 0,
              durationText: '',
              hasMedia: true,
            })
          })
        },
      })
    },

    // 选择视频
    chooseVideo() {
      wx.chooseMedia({
        count: 1,
        mediaType: ['video'],
        sourceType: ['album', 'camera'],
        maxDuration: 60,
        success: (res) => {
          const file = res.tempFiles[0]
          const tempVideoPath = file.tempFilePath
          const thumbTempPath = file.thumbTempFilePath || ''
          const duration = file.duration || 0

          console.log('[add] chooseMedia result:', {
            tempVideoPath,
            thumbTempPath,
            duration,
          })

          // 先保存视频文件
          this._saveMediaFile(tempVideoPath, 'mp4', (savedVideoPath: string) => {
            console.log('[add] 视频已保存到:', savedVideoPath)

            // 尝试保存封面缩略图
            if (thumbTempPath) {
              this._saveMediaFile(thumbTempPath, 'jpg', (savedThumbPath: string) => {
                console.log('[add] 缩略图已保存到:', savedThumbPath)
                this.setData({
                  mediaType: 'video',
                  imagePath: savedThumbPath,
                  videoPath: savedVideoPath,
                  duration,
                  durationText: formatDuration(duration),
                  hasMedia: true,
                })
              })
            } else {
              console.warn('[add] 无缩略图，尝试生成封面...')
              // 没有缩略图时，用视频路径作为 imagePath
              this.setData({
                mediaType: 'video',
                imagePath: '',
                videoPath: savedVideoPath,
                duration,
                durationText: formatDuration(duration),
                hasMedia: true,
              })
            }
          })
        },
      })
    },

    // 通用文件持久化保存（使用 copyFile 而非 saveFile 避免临时文件被移走）
    _saveMediaFile(tempFilePath: string, ext: string, callback: (path: string) => void) {
      const fs = wx.getFileSystemManager()
      const fileName = `baby_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`
      const savedPath = `${wx.env.USER_DATA_PATH}/${fileName}`
      console.log('[add] _saveMediaFile:', { src: tempFilePath, dest: savedPath })
      fs.copyFile({
        srcPath: tempFilePath,
        destPath: savedPath,
        success: () => {
          console.log('[add] copyFile 成功:', savedPath)
          // 验证文件是否真正存在
          try {
            fs.accessSync(savedPath)
            console.log('[add] 文件验证存在:', savedPath)
          } catch (e) {
            console.error('[add] 文件验证失败:', savedPath)
          }
          callback(savedPath)
        },
        fail: (err) => {
          console.error('[add] copyFile 失败:', err)
          // 降级使用临时路径
          callback(tempFilePath)
        },
      })
    },

    // 删除已选媒体
    removeMedia() {
      this.setData({
        mediaType: 'image',
        imagePath: '',
        videoPath: '',
        duration: 0,
        durationText: '',
        hasMedia: false,
      })
    },

    // 预览视频
    previewVideo() {
      // 视频选择后的简单预览（不做额外操作）
    },

    // 输入故事
    onStoryInput(e: WechatMiniprogram.Input) {
      this.setData({ story: e.detail.value })
    },

    // 选择日期
    onDateChange(e: WechatMiniprogram.PickerChange) {
      this.setData({ recordDate: e.detail.value as string })
    },

    // 选择时间
    onTimeChange(e: WechatMiniprogram.PickerChange) {
      this.setData({ recordTime: e.detail.value as string })
    },

    // 保存记录
    saveRecord() {
      if (!this.data.hasMedia) {
        wx.showToast({ title: '请先选择照片或视频', icon: 'none' })
        return
      }

      const record = {
        id: generateId(),
        mediaType: this.data.mediaType,
        imagePath: this.data.imagePath,
        videoPath: this.data.videoPath || undefined,
        duration: this.data.duration || undefined,
        story: this.data.story,
        recordDate: this.data.recordDate,
        recordTime: this.data.recordTime,
        createTime: Date.now(),
      }

      addRecord(record)
      wx.showToast({ title: '记录保存成功', icon: 'success' })

      setTimeout(() => {
        wx.navigateBack()
      }, 1200)
    },
  },
})
