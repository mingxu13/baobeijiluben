// todo.ts - 待办清单数据管理

const STORAGE_KEY = 'todo_list'

export interface TodoItem {
  id: string
  content: string
  done: boolean
  category: string       // 分类
  createTime: number
  doneTime?: number
}

// 预置分类
export const TODO_CATEGORIES = [
  { name: '全部', icon: '📋' },
  { name: '购物', icon: '🛒' },
  { name: '宝宝', icon: '👶' },
  { name: '家务', icon: '🏠' },
  { name: '工作', icon: '💼' },
  { name: '其他', icon: '📌' },
]

// 获取所有待办
export const getTodos = (): TodoItem[] => {
  try {
    const data = wx.getStorageSync(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

// 保存待办列表
const saveTodos = (list: TodoItem[]) => {
  wx.setStorageSync(STORAGE_KEY, JSON.stringify(list))
}

// 添加待办
export const addTodo = (content: string, category: string = '其他'): TodoItem => {
  const list = getTodos()
  const newItem: TodoItem = {
    id: `todo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    content,
    done: false,
    category,
    createTime: Date.now(),
  }
  list.unshift(newItem)
  saveTodos(list)
  return newItem
}

// 切换完成状态
export const toggleTodo = (id: string) => {
  const list = getTodos()
  const index = list.findIndex(item => item.id === id)
  if (index >= 0) {
    list[index].done = !list[index].done
    list[index].doneTime = list[index].done ? Date.now() : undefined
    saveTodos(list)
  }
}

// 删除待办
export const deleteTodo = (id: string) => {
  const list = getTodos().filter(item => item.id !== id)
  saveTodos(list)
}

// 清除已完成
export const clearDoneTodos = () => {
  const list = getTodos().filter(item => !item.done)
  saveTodos(list)
}

// 获取统计
export const getTodoStats = (list: TodoItem[]) => {
  const total = list.length
  const done = list.filter(item => item.done).length
  const undone = total - done
  return { total, done, undone }
}
