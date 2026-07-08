// medicine.ts - 吃药提醒主页面
import {
  getTodayMedicines,
  getMedicines,
  deleteMedicine,
  addLog,
  removeLog,
  getWeekCalendar,
  getMedicineStats,
  formatDate,
  formatFrequency,
  friendlyDate,
  TodayMedicine,
  Medicine,
  DayCalendar,
  MedicineStats,
} from '../../utils/medicine'
import {
  getSubscribeCount,
  smartRequestSubscribe,
  requestSubscribe,
  isTemplateConfigured,
  showSubscribeGuide,
} from '../../utils/subscribe'

interface MedicineDisplay extends Medicine {
  frequencyLabel: string
  timesLabel: string
}

Page({
  data: {
    // 日历
    calendar: [] as DayCalendar[],
    selectedDate: '',
    selectedDateLabel: '今天',

    // 今日药品
    todayList: [] as TodayMedicine[],
    undoneList: [] as TodayMedicine[],
    doneList: [] as TodayMedicine[],

    // 统计
    stats: {} as MedicineStats,

    // 所有药品
    allMedicines: [] as MedicineDisplay[],

    // 视图切换：today / manage
    activeTab: 'today',

    // 显示已完成
    showDone: true,

    // 订阅消息
    subscribeCount: 0,
    showSubscribeTip: false,
    templateConfigured: false,
  },

  onShow() {
    const today = formatDate(new Date())
    this.setData({ selectedDate: today, selectedDateLabel: '今天' })
    this.loadData()
    this.loadSubscribeState()
  },

  // 加载订阅状态
  loadSubscribeState() {
    const configured = isTemplateConfigured()
    const count = getSubscribeCount()
    this.setData({
      templateConfigured: configured,
      subscribeCount: count,
      showSubscribeTip: configured && count <= 0 && this.data.stats.activeMedicines > 0,
    })

    // 有启用中的药品时，智能引导订阅
    if (configured && this.data.stats.activeMedicines > 0) {
      smartRequestSubscribe(3).then(() => {
        this.setData({
          subscribeCount: getSubscribeCount(),
          showSubscribeTip: getSubscribeCount() <= 0,
        })
      })
    }
  },

  loadData() {
    const { selectedDate } = this.data

    // 加载日历
    const calendar = getWeekCalendar()

    // 加载选中日期的药品
    const todayList = getTodayMedicines(selectedDate)
    const undoneList = todayList.filter(item => !item.taken)
    const doneList = todayList.filter(item => item.taken)

    // 统计
    const stats = getMedicineStats()

    // 所有药品
    const medicines = getMedicines()
    const allMedicines: MedicineDisplay[] = medicines.map(med => ({
      ...med,
      frequencyLabel: formatFrequency(med.frequency),
      timesLabel: med.times.join('、'),
    }))

    this.setData({
      calendar,
      todayList,
      undoneList,
      doneList,
      stats,
      allMedicines,
    })
  },

  // 切换日期
  onSelectDate(e: WechatMiniprogram.TouchEvent) {
    const date = e.currentTarget.dataset.date as string
    const label = friendlyDate(date)
    this.setData({ selectedDate: date, selectedDateLabel: label })
    this.loadTodayList()
  },

  // 单独加载选中日期的药品列表
  loadTodayList() {
    const { selectedDate } = this.data
    const todayList = getTodayMedicines(selectedDate)
    const undoneList = todayList.filter(item => !item.taken)
    const doneList = todayList.filter(item => item.taken)
    this.setData({ todayList, undoneList, doneList })
  },

  // 打卡服药
  onTakeMedicine(e: WechatMiniprogram.TouchEvent) {
    const medicineId = e.currentTarget.dataset.medicineid as string
    const scheduledTime = e.currentTarget.dataset.time as string
    const { selectedDate } = this.data

    addLog(medicineId, selectedDate, scheduledTime)
    wx.showToast({ title: '已服药 ✓', icon: 'none' })

    // 添加轻微振动反馈
    wx.vibrateShort({ type: 'light' })

    this.loadData()
  },

  // 取消打卡
  onUntakeMedicine(e: WechatMiniprogram.TouchEvent) {
    const logId = e.currentTarget.dataset.logid as string
    wx.showModal({
      title: '取消服药记录',
      content: '确定取消这条服药记录吗？',
      confirmColor: '#FF6B81',
      success: (res) => {
        if (res.confirm) {
          removeLog(logId)
          this.loadData()
        }
      },
    })
  },

  // 切换Tab
  onSwitchTab(e: WechatMiniprogram.TouchEvent) {
    const tab = e.currentTarget.dataset.tab as string
    this.setData({ activeTab: tab })
  },

  // 显示/隐藏已完成
  onToggleDone() {
    this.setData({ showDone: !this.data.showDone })
  },

  // 添加药品
  onAddMedicine() {
    wx.navigateTo({ url: '/pages/medicine-edit/medicine-edit' })
  },

  // 编辑药品
  onEditMedicine(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.navigateTo({ url: `/pages/medicine-edit/medicine-edit?id=${id}` })
  },

  // 删除药品
  onDeleteMedicine(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const name = e.currentTarget.dataset.name as string
    wx.showModal({
      title: '删除药品',
      content: `确定删除「${name}」及其所有服药记录吗？`,
      confirmColor: '#FF6B81',
      success: (res) => {
        if (res.confirm) {
          deleteMedicine(id)
          this.loadData()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      },
    })
  },

  // 手动订阅提醒
  onSubscribeRemind() {
    requestSubscribe().then((count) => {
      if (count > 0) {
        wx.showToast({ title: '已开启提醒 🔔', icon: 'none' })
      }
      this.setData({
        subscribeCount: getSubscribeCount(),
        showSubscribeTip: getSubscribeCount() <= 0,
      })
    })
  },

  // 打开订阅引导
  onSubscribeGuide() {
    showSubscribeGuide()
  },
})
