const API_BASE = 'https://yxtx.setbug.cn/api';

App({
  globalData: {
    token: '',
    userInfo: null,
    API_BASE,
  },

  onLaunch() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    if (token) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
    }

    // 自动更新检测：用户重新进入小程序时，如果有新版本自动提示更新
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager();
      updateManager.onCheckForUpdate((res) => {
        if (res.hasUpdate) {
          console.log('[Update] 发现新版本');
        }
      });
      updateManager.onUpdateReady(() => {
        // 延迟1.5秒确保页面渲染完成后再弹窗
        setTimeout(() => {
          wx.showModal({
            title: '更新提示',
            content: '新版本已就绪，是否重启应用？',
            confirmText: '立即更新',
            cancelText: '稍后',
            success: (res) => {
              if (res.confirm) {
                updateManager.applyUpdate();
              }
            },
          });
        }, 1500);
      });
      updateManager.onUpdateFailed(() => {
        console.warn('[Update] 更新下载失败，下次进入会重试');
      });
    }
  },

  // 封装请求
  request(options) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${API_BASE}${options.url}`,
        method: options.method || 'GET',
        data: options.data || {},
        header: {
          'Content-Type': 'application/json',
          'Authorization': this.globalData.token ? `Bearer ${this.globalData.token}` : '',
          ...options.header,
        },
        success: (res) => {
          if (res.statusCode === 401) {
            wx.removeStorageSync('token');
            wx.removeStorageSync('userInfo');
            wx.redirectTo({ url: '/pages/login/login' });
            reject(new Error('登录已过期'));
            return;
          }
          const data = res.data;
          if (data.code !== 0) {
            wx.showToast({ title: data.message || '请求失败', icon: 'none' });
            reject(data);
            return;
          }
          resolve(data);
        },
        fail: (err) => {
          console.error('REQUEST_FAIL:', options.url, JSON.stringify(err));
          wx.showToast({ title: '网络错误', icon: 'none' });
          reject(err);
        },
      });
    });
  },
});
