// custom-tab-bar/index.ts
// Skyline 渲染器下原生 tabBar 存在「高亮但不切换页面」的已知缺陷，
// 因此改用自定义 tabBar 组件：tab 的切换走 wx.switchTab 路由 API，
// 由框架负责真正切换页面容器，本组件仅负责 UI 与高亮态。
Component({
  data: {
    selected: 0,
    color: '#999999',
    selectedColor: '#FF8BA7',
    list: [
      {
        pagePath: '/pages/index/index',
        text: '照片故事',
        icon: '/images/tab_photo.png',
        selectedIcon: '/images/tab_photo_active.png',
      },
      {
        pagePath: '/pages/tools/tools',
        text: '工具',
        icon: '/images/tab_tools.png',
        selectedIcon: '/images/tab_tools_active.png',
      },
      {
        pagePath: '/pages/profile/profile',
        text: '我的',
        icon: '/images/tab_profile.png',
        selectedIcon: '/images/tab_profile_active.png',
      },
    ],
  },
  methods: {
    switchTab(e: WechatMiniprogram.TouchEvent) {
      const { path, index } = e.currentTarget.dataset as { path: string; index: number }
      // 仅触发路由切换，高亮态由目标页面 onShow 中的 getTabBar().setData 负责，避免闪烁
      wx.switchTab({ url: path })
    },
  },
})
