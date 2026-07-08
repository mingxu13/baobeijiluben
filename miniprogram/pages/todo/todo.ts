// todo.ts - 待办清单页
import {
  getTodos,
  addTodo,
  toggleTodo,
  deleteTodo,
  clearDoneTodos,
  getTodoStats,
  TODO_CATEGORIES,
  TodoItem,
} from '../../utils/todo'

interface TodoDisplay extends TodoItem {
  categoryIcon: string
}

Page({
  data: {
    // 列表
    undoneList: [] as TodoDisplay[],
    doneList: [] as TodoDisplay[],
    stats: { total: 0, done: 0, undone: 0 },

    // 输入
    inputValue: '',
    addCategory: '其他',
    currentCategoryIcon: '📌',

    // 筛选
    filterCategory: '全部',
    categories: TODO_CATEGORIES,

    // 显示控制
    showDone: true,
    showCategoryModal: false,
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    let list = getTodos()
    const { filterCategory } = this.data

    // 按分类筛选
    if (filterCategory !== '全部') {
      list = list.filter(item => item.category === filterCategory)
    }

    const displayList: TodoDisplay[] = list.map(item => ({
      ...item,
      categoryIcon: this.getCategoryIcon(item.category),
    }))

    const undoneList = displayList.filter(item => !item.done)
    const doneList = displayList.filter(item => item.done)

    // 统计用全量数据
    const allList = getTodos()
    const stats = getTodoStats(allList)

    this.setData({ undoneList, doneList, stats })
  },

  getCategoryIcon(name: string): string {
    const cat = TODO_CATEGORIES.find(c => c.name === name)
    return cat ? cat.icon : '📌'
  },

  // 输入
  onInput(e: WechatMiniprogram.Input) {
    this.setData({ inputValue: e.detail.value })
  },

  // 添加待办
  onAddTodo() {
    const content = this.data.inputValue.trim()
    if (!content) {
      wx.showToast({ title: '请输入内容', icon: 'none' })
      return
    }
    addTodo(content, this.data.addCategory)
    this.setData({ inputValue: '' })
    this.loadData()
  },

  // 切换完成
  onToggle(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    toggleTodo(id)
    this.loadData()
  },

  // 删除
  onDelete(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    deleteTodo(id)
    this.loadData()
  },

  // 清除已完成
  onClearDone() {
    wx.showModal({
      title: '清除已完成',
      content: '确定清除所有已完成的待办吗？',
      confirmColor: '#FF6B81',
      success: (res) => {
        if (res.confirm) {
          clearDoneTodos()
          this.loadData()
          wx.showToast({ title: '已清除', icon: 'success' })
        }
      },
    })
  },

  // 分类筛选
  onFilterCategory(e: WechatMiniprogram.TouchEvent) {
    const name = e.currentTarget.dataset.name as string
    this.setData({ filterCategory: name })
    this.loadData()
  },

  // 显示/隐藏已完成
  onToggleDoneVisible() {
    this.setData({ showDone: !this.data.showDone })
  },

  // 分类选择弹窗
  onShowCategoryPicker() {
    this.setData({ showCategoryModal: true })
  },

  onHideCategoryPicker() {
    this.setData({ showCategoryModal: false })
  },

  onSelectCategory(e: WechatMiniprogram.TouchEvent) {
    const name = e.currentTarget.dataset.name as string
    const icon = e.currentTarget.dataset.icon as string
    this.setData({
      addCategory: name,
      currentCategoryIcon: icon,
      showCategoryModal: false,
    })
  },
})
