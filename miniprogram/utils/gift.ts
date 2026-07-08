// 人情记账本 - 数据模型与存储工具

// 送礼原因枚举
export const GIFT_REASONS = [
  '结婚', '搬家', '生病', '生日', '满月', '升学',
  '乔迁', '开业', '过年', '丧事', '其他',
] as const

// 记录方向：我送给对方 / 对方送给我
export type GiftDirection = 'send' | 'receive'

// 单条礼金记录
export interface GiftRecord {
  id: string                // 唯一ID
  contactName: string       // 联系人姓名
  direction: GiftDirection  // 方向
  amount: number            // 金额（元）
  reason: string            // 原因
  note: string              // 备注
  date: string              // 日期 YYYY-MM-DD
  createTime: number        // 创建时间戳
}

// 联系人汇总信息
export interface ContactSummary {
  name: string              // 姓名
  totalSend: number         // 我送出总额
  totalReceive: number      // 我收到总额
  recordCount: number       // 记录条数
  balance: number           // 差额（收到 - 送出）
  isBalanced: boolean       // 是否金额一致
  latestDate: string        // 最近记录日期
}

const STORAGE_KEY = 'gift_records'

// 生成唯一ID
const generateGiftId = (): string => {
  return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// 获取所有礼金记录
export const getGiftRecords = (): GiftRecord[] => {
  return wx.getStorageSync(STORAGE_KEY) || []
}

// 保存所有礼金记录
export const saveGiftRecords = (records: GiftRecord[]): void => {
  wx.setStorageSync(STORAGE_KEY, records)
}

// 添加一条记录
export const addGiftRecord = (record: Omit<GiftRecord, 'id' | 'createTime'>): GiftRecord => {
  const records = getGiftRecords()
  const newRecord: GiftRecord = {
    ...record,
    id: generateGiftId(),
    createTime: Date.now(),
  }
  records.unshift(newRecord)
  // 按日期降序排列
  records.sort((a, b) => b.date.localeCompare(a.date))
  saveGiftRecords(records)
  return newRecord
}

// 更新一条记录
export const updateGiftRecord = (id: string, updates: Partial<GiftRecord>): void => {
  const records = getGiftRecords()
  const index = records.findIndex(r => r.id === id)
  if (index >= 0) {
    records[index] = { ...records[index], ...updates }
    saveGiftRecords(records)
  }
}

// 删除一条记录
export const deleteGiftRecord = (id: string): void => {
  const records = getGiftRecords()
  saveGiftRecords(records.filter(r => r.id !== id))
}

// 获取联系人列表及汇总
export const getContactSummaries = (): ContactSummary[] => {
  const records = getGiftRecords()
  const map = new Map<string, { send: number; receive: number; count: number; latestDate: string }>()

  for (const r of records) {
    const name = r.contactName
    if (!map.has(name)) {
      map.set(name, { send: 0, receive: 0, count: 0, latestDate: r.date })
    }
    const info = map.get(name)!
    if (r.direction === 'send') {
      info.send += r.amount
    } else {
      info.receive += r.amount
    }
    info.count++
    if (r.date > info.latestDate) {
      info.latestDate = r.date
    }
  }

  const summaries: ContactSummary[] = []
  map.forEach((info, name) => {
    const balance = info.receive - info.send
    summaries.push({
      name,
      totalSend: info.send,
      totalReceive: info.receive,
      recordCount: info.count,
      balance,
      isBalanced: info.send > 0 && info.receive > 0 && info.send === info.receive,
      latestDate: info.latestDate,
    })
  })

  // 按最近日期降序
  summaries.sort((a, b) => b.latestDate.localeCompare(a.latestDate))
  return summaries
}

// 获取指定联系人的所有记录
export const getRecordsByContact = (name: string): GiftRecord[] => {
  return getGiftRecords().filter(r => r.contactName === name)
}

// 获取所有不重复的联系人名称
export const getAllContactNames = (): string[] => {
  const records = getGiftRecords()
  const names = new Set<string>()
  for (const r of records) {
    names.add(r.contactName)
  }
  return Array.from(names).sort()
}

// 统计总览
export interface GiftOverview {
  totalSend: number
  totalReceive: number
  balance: number
  contactCount: number
  recordCount: number
}

export const getGiftOverview = (): GiftOverview => {
  const records = getGiftRecords()
  let totalSend = 0
  let totalReceive = 0
  const names = new Set<string>()

  for (const r of records) {
    names.add(r.contactName)
    if (r.direction === 'send') {
      totalSend += r.amount
    } else {
      totalReceive += r.amount
    }
  }

  return {
    totalSend,
    totalReceive,
    balance: totalReceive - totalSend,
    contactCount: names.size,
    recordCount: records.length,
  }
}
