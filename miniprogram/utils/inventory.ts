// inventory.ts - 我的存量数据管理

const STORAGE_KEY = 'inventory_data'

// 预设卡片颜色
export const CARD_COLORS = [
  '#4CAF50', '#66BB6A', '#81C784',
  '#42A5F5', '#5C6BC0', '#7E57C2',
  '#FF7043', '#EC407A', '#AB47BC',
  '#26A69A', '#8D6E63', '#78909C',
]

/** 物品 */
export interface InventoryItem {
  id: string
  name: string
  count: number
  color: string
  remark: string
  categoryId: string
  createdAt: string
}

/** 分类 */
export interface InventoryCategory {
  id: string
  name: string
  createdAt: string
}

/** 完整数据 */
interface InventoryData {
  categories: InventoryCategory[]
  items: InventoryItem[]
}

function getData(): InventoryData {
  const data = wx.getStorageSync(STORAGE_KEY)
  if (!data || typeof data !== 'object') {
    return { categories: [], items: [] }
  }
  return data as InventoryData
}

function saveData(data: InventoryData): void {
  wx.setStorageSync(STORAGE_KEY, data)
}

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// ========== 分类操作 ==========

export function getCategories(): InventoryCategory[] {
  return getData().categories
}

export function addCategory(name: string): InventoryCategory {
  const data = getData()
  const cat: InventoryCategory = {
    id: genId(),
    name,
    createdAt: new Date().toISOString(),
  }
  data.categories.push(cat)
  saveData(data)
  return cat
}

export function updateCategory(id: string, name: string): void {
  const data = getData()
  const cat = data.categories.find(c => c.id === id)
  if (cat) {
    cat.name = name
    saveData(data)
  }
}

export function deleteCategory(id: string): void {
  const data = getData()
  data.categories = data.categories.filter(c => c.id !== id)
  data.items = data.items.filter(i => i.categoryId !== id)
  saveData(data)
}

// ========== 物品操作 ==========

export function getItems(): InventoryItem[] {
  return getData().items
}

export function getItemsByCategory(categoryId: string): InventoryItem[] {
  return getData().items.filter(i => i.categoryId === categoryId)
}

export function addItem(name: string, count: number, categoryId: string, color?: string, remark?: string): InventoryItem {
  const data = getData()
  const item: InventoryItem = {
    id: genId(),
    name,
    count: Math.max(0, count),
    color: color || CARD_COLORS[data.items.length % CARD_COLORS.length],
    remark: remark || '',
    categoryId,
    createdAt: new Date().toISOString(),
  }
  data.items.push(item)
  saveData(data)
  return item
}

export function updateItem(id: string, updates: Partial<Pick<InventoryItem, 'name' | 'count' | 'color' | 'categoryId' | 'remark'>>): void {
  const data = getData()
  const item = data.items.find(i => i.id === id)
  if (item) {
    if (updates.name !== undefined) item.name = updates.name
    if (updates.count !== undefined) item.count = Math.max(0, updates.count)
    if (updates.color !== undefined) item.color = updates.color
    if (updates.categoryId !== undefined) item.categoryId = updates.categoryId
    if (updates.remark !== undefined) item.remark = updates.remark
    saveData(data)
  }
}

export function changeItemCount(id: string, delta: number): number {
  const data = getData()
  const item = data.items.find(i => i.id === id)
  if (item) {
    item.count = Math.max(0, item.count + delta)
    saveData(data)
    return item.count
  }
  return 0
}

export function deleteItem(id: string): void {
  const data = getData()
  data.items = data.items.filter(i => i.id !== id)
  saveData(data)
}

// ========== 统计 ==========

export interface CategoryStats {
  category: InventoryCategory
  items: InventoryItem[]
  itemCount: number
  totalCount: number
}

export function getCategoryStats(): CategoryStats[] {
  const data = getData()
  return data.categories.map(cat => {
    const items = data.items
      .filter(i => i.categoryId === cat.id)
      .map(i => ({ ...i, remark: i.remark || '' }))
    return {
      category: cat,
      items,
      itemCount: items.length,
      totalCount: items.reduce((sum, i) => sum + i.count, 0),
    }
  })
}

export function getOverallStats(): { categoryCount: number; itemCount: number; totalCount: number } {
  const data = getData()
  return {
    categoryCount: data.categories.length,
    itemCount: data.items.length,
    totalCount: data.items.reduce((sum, i) => sum + i.count, 0),
  }
}
