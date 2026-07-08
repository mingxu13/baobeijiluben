// 媒体类型
export type MediaType = 'image' | 'video'

// 记录数据结构
export interface BabyRecord {
  id: string
  mediaType: MediaType    // 媒体类型：图片或视频
  imagePath: string       // 图片本地路径（图片时为原图，视频时为封面缩略图）
  videoPath?: string      // 视频本地路径（仅视频类型）
  duration?: number       // 视频时长（秒，仅视频类型）
  story: string           // 照片/视频背后的故事
  recordDate: string      // 记录日期 YYYY-MM-DD
  recordTime: string      // 记录时间 HH:mm
  createTime: number      // 创建时间戳
}

// 格式化视频时长显示 (秒 → mm:ss)
export const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${padZero(mins)}:${padZero(secs)}`
}

// 格式化日期为 YYYY-MM-DD
export const formatDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  return `${year}-${padZero(month)}-${padZero(day)}`
}

// 格式化时间为 HH:mm
export const formatTime = (date: Date): string => {
  const hour = date.getHours()
  const minute = date.getMinutes()
  return `${padZero(hour)}:${padZero(minute)}`
}

// 数字补零
const padZero = (n: number): string => {
  return n < 10 ? '0' + n : '' + n
}

// 友好的日期显示
export const friendlyDate = (dateStr: string): string => {
  const today = formatDate(new Date())
  const yesterday = formatDate(new Date(Date.now() - 86400000))
  if (dateStr === today) return '今天'
  if (dateStr === yesterday) return '昨天'
  // 只显示月-日
  const parts = dateStr.split('-')
  return `${parseInt(parts[1])}月${parseInt(parts[2])}日`
}

// 友好的年份显示
export const friendlyYear = (dateStr: string): string => {
  const parts = dateStr.split('-')
  return parts[0] + '年'
}

// 生成唯一ID
export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// 获取所有记录
export const getRecords = (): BabyRecord[] => {
  return wx.getStorageSync('baby_records') || []
}

// 保存所有记录
export const saveRecords = (records: BabyRecord[]): void => {
  wx.setStorageSync('baby_records', records)
}

// 添加一条记录
export const addRecord = (record: BabyRecord): void => {
  const records = getRecords()
  records.unshift(record)
  // 按日期降序排列
  records.sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate)
    if (dateCompare !== 0) return dateCompare
    return b.recordTime.localeCompare(a.recordTime)
  })
  saveRecords(records)
}

// 更新一条记录
export const updateRecord = (id: string, updates: Partial<BabyRecord>): void => {
  const records = getRecords()
  const index = records.findIndex(r => r.id === id)
  if (index >= 0) {
    records[index] = { ...records[index], ...updates }
    saveRecords(records)
  }
}

// 删除一条记录
export const deleteRecord = (id: string): void => {
  const records = getRecords()
  const filtered = records.filter(r => r.id !== id)
  saveRecords(filtered)
}

// 按日期分组记录
export interface GroupedRecords {
  date: string
  friendlyDate: string
  year: string
  records: BabyRecord[]
}

export const groupRecordsByDate = (records: BabyRecord[]): GroupedRecords[] => {
  const map = new Map<string, BabyRecord[]>()
  for (const record of records) {
    const key = record.recordDate
    if (!map.has(key)) {
      map.set(key, [])
    }
    map.get(key)!.push(record)
  }

  const groups: GroupedRecords[] = []
  map.forEach((recs, date) => {
    groups.push({
      date,
      friendlyDate: friendlyDate(date),
      year: friendlyYear(date),
      records: recs,
    })
  })

  // 按日期降序
  groups.sort((a, b) => b.date.localeCompare(a.date))
  return groups
}
