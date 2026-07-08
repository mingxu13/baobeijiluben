// subscribe.ts - 微信订阅消息管理
//
// 使用说明：
// 1. 前往微信公众平台 → 功能 → 订阅消息 → 选用模板
// 2. 搜索「用药提醒」或「服药提醒」类模板，选用后获取模板 ID
// 3. 将下面的 MEDICINE_REMIND_TMPL_ID 替换为你的模板 ID
//
// 模板内容建议包含的字段：
//   - thing1: 药品名称
//   - time2: 服药时间
//   - thing3: 用量/备注

// ⚠️ 请替换为你在微信公众平台申请的模板 ID
const MEDICINE_REMIND_TMPL_ID = 'your_template_id_here'

const SUBSCRIBE_COUNT_KEY = 'medicine_subscribe_count'
const SUBSCRIBE_LAST_ASK_KEY = 'medicine_subscribe_last_ask'

// ==================== 订阅消息管理 ====================

// 获取剩余订阅次数
export const getSubscribeCount = (): number => {
  try {
    const count = wx.getStorageSync(SUBSCRIBE_COUNT_KEY)
    return count ? Number(count) : 0
  } catch {
    return 0
  }
}

// 增加订阅次数
const addSubscribeCount = (n: number) => {
  const current = getSubscribeCount()
  wx.setStorageSync(SUBSCRIBE_COUNT_KEY, String(current + n))
}

// 消耗一次订阅次数（发送消息后调用）
export const consumeSubscribeCount = () => {
  const current = getSubscribeCount()
  if (current > 0) {
    wx.setStorageSync(SUBSCRIBE_COUNT_KEY, String(current - 1))
  }
}

// 是否已配置模板 ID
export const isTemplateConfigured = (): boolean => {
  return MEDICINE_REMIND_TMPL_ID !== 'your_template_id_here' && MEDICINE_REMIND_TMPL_ID.length > 0
}

// 获取模板 ID
export const getTemplateId = (): string => {
  return MEDICINE_REMIND_TMPL_ID
}

// ==================== 请求订阅 ====================

// 请求用户订阅消息
// 返回值：用户同意订阅的次数
export const requestSubscribe = (): Promise<number> => {
  return new Promise((resolve) => {
    if (!isTemplateConfigured()) {
      console.warn('[subscribe] 模板 ID 未配置，跳过订阅')
      resolve(0)
      return
    }

    wx.requestSubscribeMessage({
      tmplIds: [MEDICINE_REMIND_TMPL_ID],
      success: (res) => {
        const status = res[MEDICINE_REMIND_TMPL_ID]
        if (status === 'accept') {
          addSubscribeCount(1)
          resolve(1)
        } else {
          // reject / ban / filter
          resolve(0)
        }
      },
      fail: () => {
        resolve(0)
      },
    })
  })
}

// 智能请求订阅：只有当剩余次数不足时才弹窗
// threshold: 剩余次数低于此值时弹窗（默认3）
export const smartRequestSubscribe = async (threshold: number = 3): Promise<void> => {
  const count = getSubscribeCount()
  if (count >= threshold) return

  // 防止频繁弹窗：同一天内最多弹一次
  const today = new Date().toISOString().slice(0, 10)
  const lastAsk = wx.getStorageSync(SUBSCRIBE_LAST_ASK_KEY) as string
  if (lastAsk === today) return

  wx.setStorageSync(SUBSCRIBE_LAST_ASK_KEY, today)
  await requestSubscribe()
}

// ==================== 引导提示 ====================

// 显示订阅引导（当用户拒绝或关闭了订阅权限时）
export const showSubscribeGuide = () => {
  wx.showModal({
    title: '开启服药提醒',
    content: '开启后，到点会通过微信「服务通知」提醒你吃药。\n\n如果之前选择了「拒绝」，可以在小程序设置中重新开启。',
    confirmText: '去设置',
    cancelText: '暂不开启',
    success: (res) => {
      if (res.confirm) {
        wx.openSetting()
      }
    },
  })
}

// 检查是否需要提示用户订阅
export const checkAndPromptSubscribe = (medicineCount: number): void => {
  if (!isTemplateConfigured()) return
  if (medicineCount === 0) return

  const count = getSubscribeCount()
  if (count <= 0) {
    // 展示温和的提示，不强制弹窗
    // 由 UI 层展示「订阅提醒」入口
  }
}

// ==================== 消息数据构建 ====================

// 构建服药提醒的消息数据（供云函数使用）
export interface MedicineRemindData {
  touser: string         // 用户 openId
  template_id: string
  page: string           // 点击跳转页面
  data: {
    thing1: { value: string }   // 药品名称
    time2: { value: string }    // 服药时间
    thing3: { value: string }   // 用量/备注
  }
}

export const buildRemindData = (
  openId: string,
  medicineName: string,
  time: string,
  dosage: string,
): MedicineRemindData => {
  return {
    touser: openId,
    template_id: MEDICINE_REMIND_TMPL_ID,
    page: '/pages/medicine/medicine',
    data: {
      thing1: { value: medicineName },
      time2: { value: time },
      thing3: { value: dosage },
    },
  }
}
