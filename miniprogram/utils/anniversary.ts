// anniversary.ts - 纪念日数据管理

const STORAGE_KEY = 'anniversary_list'

export interface Anniversary {
  id: string
  title: string
  date: string        // YYYY-MM-DD
  icon: string        // emoji 图标
  repeat: 'none' | 'yearly'  // 是否每年重复
  note: string
  createTime: number
}

// 获取所有纪念日
export const getAnniversaries = (): Anniversary[] => {
  try {
    const data = wx.getStorageSync(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

// 保存纪念日列表
const saveAnniversaries = (list: Anniversary[]) => {
  wx.setStorageSync(STORAGE_KEY, JSON.stringify(list))
}

// 添加纪念日
export const addAnniversary = (item: Omit<Anniversary, 'id' | 'createTime'>): Anniversary => {
  const list = getAnniversaries()
  const newItem: Anniversary = {
    ...item,
    id: `ann_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createTime: Date.now(),
  }
  list.push(newItem)
  saveAnniversaries(list)
  return newItem
}

// 更新纪念日
export const updateAnniversary = (id: string, data: Partial<Anniversary>) => {
  const list = getAnniversaries()
  const index = list.findIndex(item => item.id === id)
  if (index >= 0) {
    list[index] = { ...list[index], ...data }
    saveAnniversaries(list)
  }
}

// 删除纪念日
export const deleteAnniversary = (id: string) => {
  const list = getAnniversaries().filter(item => item.id !== id)
  saveAnniversaries(list)
}

// 计算距离目标日期的天数（正数=未来，负数=已过）
export const calcDaysLeft = (dateStr: string, repeat: 'none' | 'yearly'): number => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (repeat === 'yearly') {
    // 每年重复：找到今年或下一个最近的纪念日
    const target = new Date(dateStr)
    const thisYear = new Date(today.getFullYear(), target.getMonth(), target.getDate())
    thisYear.setHours(0, 0, 0, 0)

    if (thisYear.getTime() >= today.getTime()) {
      return Math.round((thisYear.getTime() - today.getTime()) / 86400000)
    }
    // 今年的已过，算明年的
    const nextYear = new Date(today.getFullYear() + 1, target.getMonth(), target.getDate())
    nextYear.setHours(0, 0, 0, 0)
    return Math.round((nextYear.getTime() - today.getTime()) / 86400000)
  }

  // 不重复：直接算差值
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

// 计算已经过了多少天（从目标日期到今天）
export const calcDaysPassed = (dateStr: string): number => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  return Math.round((today.getTime() - target.getTime()) / 86400000)
}

// 计算周年数
export const calcYears = (dateStr: string): number => {
  const today = new Date()
  const target = new Date(dateStr)
  let years = today.getFullYear() - target.getFullYear()
  const monthDiff = today.getMonth() - target.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < target.getDate())) {
    years--
  }
  return Math.max(0, years)
}

// 预置图标列表
export const ICON_LIST = [
  '❤️', '🎂', '💍', '👶', '🎓', '🏠', '✈️', '🎄',
  '🌹', '🎁', '📅', '⭐', '🎉', '💕', '🍰', '🎊',
]

// 格式化日期为友好文字
export const formatDateFriendly = (dateStr: string): string => {
  const date = new Date(dateStr)
  const month = date.getMonth() + 1
  const day = date.getDate()
  return `${month}月${day}日`
}
