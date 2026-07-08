// tool-config.ts - 工具显示/隐藏配置

const STORAGE_KEY = 'tool_visibility'
const MANAGED_KEY = 'tool_managed'

export interface ToolDef {
  id: string
  icon: string
  title: string
  desc: string
  url: string
  defaultVisible: boolean
}

// 全量工具注册表（新增工具在这里添加即可）
export const ALL_TOOLS: ToolDef[] = [
  {
    id: 'gift_book',
    icon: '🧧',
    title: '人情记账本',
    desc: '记录人情往来，送礼收礼一目了然',
    url: '/pages/gift/gift',
    defaultVisible: true,
  },
  {
    id: 'gold_price',
    icon: '💰',
    title: '黄金助手',
    desc: '实时金价查看与持仓收益管理',
    url: '/pages/gold/gold',
    defaultVisible: true,
  },
  {
    id: 'anniversary',
    icon: '📅',
    title: '纪念日',
    desc: '重要日子倒数提醒，不再错过',
    url: '/pages/anniversary/anniversary',
    defaultVisible: true,
  },
  {
    id: 'todo',
    icon: '✅',
    title: '待办清单',
    desc: '购物、家务、工作，一键管理',
    url: '/pages/todo/todo',
    defaultVisible: false,
  },
  {
    id: 'medicine',
    icon: '💊',
    title: '吃药提醒',
    desc: '一日三次？饭前饭后？节奏不再乱',
    url: '/pages/medicine/medicine',
    defaultVisible: false,
  },
  {
    id: 'inventory',
    icon: '📦',
    title: '我的存量',
    desc: '记录物品库存，囤货一目了然',
    url: '/pages/inventory/inventory',
    defaultVisible: true,
  },
]

type VisMap = Record<string, boolean>

function getMap(): VisMap {
  const v = wx.getStorageSync(STORAGE_KEY)
  return (v && typeof v === 'object') ? v as VisMap : {}
}

function saveMap(m: VisMap): void {
  wx.setStorageSync(STORAGE_KEY, m)
}

export function isToolVisible(id: string): boolean {
  const m = getMap()
  if (id in m) return m[id]
  const t = ALL_TOOLS.find(x => x.id === id)
  return t ? t.defaultVisible : true
}

export function setToolVisible(id: string, visible: boolean): void {
  const m = getMap()
  m[id] = visible
  saveMap(m)
  wx.setStorageSync(MANAGED_KEY, true)
}

/** 用户是否操作过工具箱管理 */
export function hasManaged(): boolean {
  return !!wx.getStorageSync(MANAGED_KEY)
}

/** 获取工具tab应该展示的工具列表 */
export function getVisibleTools(): ToolDef[] {
  return ALL_TOOLS.filter(t => isToolVisible(t.id))
}
