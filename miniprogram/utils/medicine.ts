// medicine.ts - 吃药提醒数据管理

const STORAGE_KEY = 'medicine_list'
const LOG_KEY = 'medicine_logs'

// 药品信息
export interface Medicine {
  id: string
  name: string            // 药品名称
  dosage: string          // 用量（如 "1片"、"2粒"）
  frequency: number       // 服用频率（每N天一次）
  times: string[]         // 每天服用时间（如 ["08:00", "20:00"]）
  startDate: string       // 开始服用日期 YYYY-MM-DD
  endDate: string         // 结束日期（空串表示长期）
  icon: string            // emoji 图标
  note: string            // 备注
  enabled: boolean        // 是否启用
  createTime: number
}

// 服药打卡记录
export interface MedicineLog {
  id: string
  medicineId: string      // 药品ID
  date: string            // 打卡日期 YYYY-MM-DD
  time: string            // 打卡时间 HH:mm
  scheduledTime: string   // 计划时间 HH:mm
  createTime: number
}

// 今日药品展示项
export interface TodayMedicine {
  medicine: Medicine
  scheduledTime: string   // 计划时间
  taken: boolean          // 是否已服用
  logId: string           // 打卡记录ID（已服用时）
}

// 预置图标
export const MEDICINE_ICONS = [
  '💊', '💉', '🩹', '🫁', '❤️‍🩹', '🏥', '🧴', '🩺',
  '🌿', '🍵', '🧪', '⏰', '🫀', '👁️', '🦷', '🧠',
]

// 预置频率选项
export const FREQUENCY_OPTIONS = [
  { value: 1, label: '每天' },
  { value: 2, label: '每2天' },
  { value: 3, label: '每3天' },
  { value: 4, label: '每4天' },
  { value: 5, label: '每5天' },
  { value: 6, label: '每6天' },
  { value: 7, label: '每周' },
  { value: 14, label: '每两周' },
  { value: 30, label: '每月' },
]

// 预置时间选项
export const TIME_OPTIONS = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30',
  '09:00', '10:00', '11:00', '12:00', '13:00', '14:00',
  '15:00', '16:00', '17:00', '18:00', '19:00', '20:00',
  '21:00', '22:00',
]

// ==================== 药品 CRUD ====================

export const getMedicines = (): Medicine[] => {
  try {
    const data = wx.getStorageSync(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

const saveMedicines = (list: Medicine[]) => {
  wx.setStorageSync(STORAGE_KEY, JSON.stringify(list))
}

export const addMedicine = (item: Omit<Medicine, 'id' | 'createTime'>): Medicine => {
  const list = getMedicines()
  const newItem: Medicine = {
    ...item,
    id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createTime: Date.now(),
  }
  list.push(newItem)
  saveMedicines(list)
  return newItem
}

export const updateMedicine = (id: string, data: Partial<Medicine>) => {
  const list = getMedicines()
  const index = list.findIndex(item => item.id === id)
  if (index >= 0) {
    list[index] = { ...list[index], ...data }
    saveMedicines(list)
  }
}

export const deleteMedicine = (id: string) => {
  const list = getMedicines().filter(item => item.id !== id)
  saveMedicines(list)
  // 同时清除相关打卡记录
  const logs = getLogs().filter(log => log.medicineId !== id)
  saveLogs(logs)
}

export const getMedicineById = (id: string): Medicine | undefined => {
  return getMedicines().find(item => item.id === id)
}

// ==================== 打卡记录 CRUD ====================

export const getLogs = (): MedicineLog[] => {
  try {
    const data = wx.getStorageSync(LOG_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

const saveLogs = (list: MedicineLog[]) => {
  wx.setStorageSync(LOG_KEY, JSON.stringify(list))
}

// 打卡（标记已服药）
export const addLog = (medicineId: string, date: string, scheduledTime: string): MedicineLog => {
  const logs = getLogs()
  const now = new Date()
  const newLog: MedicineLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    medicineId,
    date,
    time: `${padZero(now.getHours())}:${padZero(now.getMinutes())}`,
    scheduledTime,
    createTime: Date.now(),
  }
  logs.push(newLog)
  saveLogs(logs)
  return newLog
}

// 取消打卡
export const removeLog = (logId: string) => {
  const logs = getLogs().filter(log => log.id !== logId)
  saveLogs(logs)
}

// 获取某天某药品的打卡记录
export const getLogsByDateAndMedicine = (date: string, medicineId: string): MedicineLog[] => {
  return getLogs().filter(log => log.date === date && log.medicineId === medicineId)
}

// ==================== 用药计划计算 ====================

// 判断某天某药品是否需要服用
export const shouldTakeMedicine = (medicine: Medicine, dateStr: string): boolean => {
  if (!medicine.enabled) return false

  const targetDate = new Date(dateStr)
  targetDate.setHours(0, 0, 0, 0)
  const startDate = new Date(medicine.startDate)
  startDate.setHours(0, 0, 0, 0)

  // 还没到开始日期
  if (targetDate < startDate) return false

  // 已经过了结束日期
  if (medicine.endDate) {
    const endDate = new Date(medicine.endDate)
    endDate.setHours(0, 0, 0, 0)
    if (targetDate > endDate) return false
  }

  // 计算天数差，判断是否是服药日
  const daysDiff = Math.round((targetDate.getTime() - startDate.getTime()) / 86400000)
  return daysDiff % medicine.frequency === 0
}

// 获取今日需要服用的药品列表
export const getTodayMedicines = (dateStr?: string): TodayMedicine[] => {
  const today = dateStr || formatDate(new Date())
  const medicines = getMedicines()
  const logs = getLogs()
  const result: TodayMedicine[] = []

  for (const med of medicines) {
    if (!shouldTakeMedicine(med, today)) continue

    // 每个服药时间生成一条
    for (const time of med.times) {
      const matchingLog = logs.find(
        log => log.date === today && log.medicineId === med.id && log.scheduledTime === time
      )
      result.push({
        medicine: med,
        scheduledTime: time,
        taken: !!matchingLog,
        logId: matchingLog ? matchingLog.id : '',
      })
    }
  }

  // 按时间排序
  result.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime))
  return result
}

// 获取近7天的用药日历数据
export interface DayCalendar {
  date: string            // YYYY-MM-DD
  weekday: string         // 星期几
  dayLabel: string        // 日期显示（如"30"）
  isToday: boolean
  totalCount: number      // 需要服药的总次数
  takenCount: number      // 已服药次数
  allDone: boolean        // 是否全部完成
}

export const getWeekCalendar = (): DayCalendar[] => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  const calendar: DayCalendar[] = []

  for (let i = -3; i <= 3; i++) {
    const d = new Date(today.getTime() + i * 86400000)
    const dateStr = formatDate(d)
    const items = getTodayMedicines(dateStr)
    const takenCount = items.filter(item => item.taken).length

    calendar.push({
      date: dateStr,
      weekday: i === 0 ? '今' : weekdays[d.getDay()],
      dayLabel: String(d.getDate()),
      isToday: i === 0,
      totalCount: items.length,
      takenCount,
      allDone: items.length > 0 && takenCount === items.length,
    })
  }

  return calendar
}

// 获取统计信息
export interface MedicineStats {
  totalMedicines: number   // 药品总数
  activeMedicines: number  // 启用中的药品数
  todayTotal: number       // 今日需服药次数
  todayTaken: number       // 今日已服药次数
}

export const getMedicineStats = (): MedicineStats => {
  const medicines = getMedicines()
  const todayItems = getTodayMedicines()
  return {
    totalMedicines: medicines.length,
    activeMedicines: medicines.filter(m => m.enabled).length,
    todayTotal: todayItems.length,
    todayTaken: todayItems.filter(item => item.taken).length,
  }
}

// ==================== 工具函数 ====================

const padZero = (n: number): string => {
  return n < 10 ? '0' + n : '' + n
}

export const formatDate = (date: Date): string => {
  return `${date.getFullYear()}-${padZero(date.getMonth() + 1)}-${padZero(date.getDate())}`
}

export const formatFrequency = (frequency: number): string => {
  const option = FREQUENCY_OPTIONS.find(o => o.value === frequency)
  return option ? option.label : `每${frequency}天`
}

// 友好的日期显示
export const friendlyDate = (dateStr: string): string => {
  const today = formatDate(new Date())
  const yesterday = formatDate(new Date(Date.now() - 86400000))
  const tomorrow = formatDate(new Date(Date.now() + 86400000))
  if (dateStr === today) return '今天'
  if (dateStr === yesterday) return '昨天'
  if (dateStr === tomorrow) return '明天'
  const parts = dateStr.split('-')
  return `${parseInt(parts[1])}月${parseInt(parts[2])}日`
}
