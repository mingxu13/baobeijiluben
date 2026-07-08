// backup.ts - 数据备份与恢复

// 需要备份的数据 key 列表（不含缓存类数据）
const BACKUP_KEYS = [
  'baby_records',
  'gold_holdings',
  'medicine_list',
  'medicine_logs',
  'gift_records',
  'anniversary_list',
  'todo_list',
  'inventory_data',
  'tool_visibility',
  'tool_managed',
  'medicine_subscribe_count',
  'medicine_subscribe_last_ask',
]

const BACKUP_PREFIX = 'BX Backup:'

/** 导出所有数据为文本码 */
export function exportData(): string {
  const data: Record<string, any> = {}
  for (const key of BACKUP_KEYS) {
    const val = wx.getStorageSync(key)
    if (val !== '' && val !== null && val !== undefined) {
      data[key] = val
    }
  }
  return BACKUP_PREFIX + JSON.stringify(data)
}

/** 从文本码导入数据，返回导入的 key 数量 */
export function importData(code: string): number {
  const trimmed = code.trim()
  if (!trimmed.startsWith(BACKUP_PREFIX)) {
    throw new Error('备份码格式不正确')
  }

  const payload = trimmed.substring(BACKUP_PREFIX.length)
  let data: Record<string, any>

  try {
    data = JSON.parse(payload)
  } catch (e) {
    throw new Error('备份码无法解析')
  }

  if (!data || typeof data !== 'object') {
    throw new Error('备份码数据格式错误')
  }

  let count = 0
  for (const key of BACKUP_KEYS) {
    if (key in data) {
      wx.setStorageSync(key, data[key])
      count++
    }
  }

  return count
}

/** 获取备份数据概要（用于展示） */
export function getBackupSummary(): { keyCount: number; dataSize: string } {
  let keyCount = 0
  let totalSize = 0
  for (const key of BACKUP_KEYS) {
    const val = wx.getStorageSync(key)
    if (val !== '' && val !== null && val !== undefined) {
      keyCount++
      totalSize += JSON.stringify(val).length
    }
  }
  const sizeStr = totalSize > 1024
    ? (totalSize / 1024).toFixed(1) + 'KB'
    : totalSize + 'B'
  return { keyCount, dataSize: sizeStr }
}
