const API_BASE = 'https://yxtx.cxnnn.cn/api';

App({
  globalData: {
    token: '',
    userInfo: null,
    API_BASE,
  },

  // 更新日志 —— 每次发版在这里写更新内容，只显示一次
  updateNotes: {
    '3.1.7': '🔧 修复与优化\n\n• 地图页面：修复紫色标记叠灰色问题\n• 地图筛选：新增建设步骤筛选（基础/放线/立杆/调试）\n• 首页：修复 today-steps 接口报错\n• 自动更新：重新进入即可获取最新版本',
    '3.1.12': '🆕 v3.1.12 更新内容\n\n• 工单导出：修复导出功能无法使用的问题\n• 域名切换：系统已迁移到新域名 cxnnn.cn\n• 自动更新：每次更新自动提示更新内容',
  },

  onLaunch() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    if (token) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
    }

    // 版本更新日志：先显示更新内容，完成后再启动自动更新检测
    this._checkUpdateNotes(() => {
      // 自动更新检测：微信后台静默下载新版本（在更新日志弹窗关闭后启动）
      if (wx.canIUse('getUpdateManager')) {
        const updateManager = wx.getUpdateManager();
        updateManager.onCheckForUpdate((res) => {
          if (res.hasUpdate) {
            console.log('[Update] 发现新版本');
          }
        });
        updateManager.onUpdateReady(() => {
          wx.showModal({
            title: '发现新版本',
            content: '新版本已下载，重启后生效',
            confirmText: '立即重启',
            cancelText: '稍后',
            success: (res) => {
              if (res.confirm) {
                updateManager.applyUpdate();
              }
            },
          });
        });
        updateManager.onUpdateFailed(() => {
          console.warn('[Update] 更新下载失败，下次进入会重试');
        });
      }
    });
  },

  _checkUpdateNotes(callback) {
    try {
      const versions = Object.keys(this.updateNotes).sort((a,b) => {
        const pa = a.split('.').map(Number); const pb = b.split('.').map(Number);
        return (pa[0]-pb[0])||(pa[1]-pb[1])||(pa[2]-pb[2]);
      });
      const latestVersion = versions[versions.length - 1];
      const lastSeen = wx.getStorageSync('lastSeenVersion');
      console.log('[UpdateNotes] latest:', latestVersion, 'lastSeen:', lastSeen);
      if (lastSeen !== latestVersion && this.updateNotes[latestVersion]) {
        wx.showModal({
          title: '🆕 v' + latestVersion + ' 更新内容',
          content: this.updateNotes[latestVersion],
          showCancel: false,
          confirmText: '知道了',
          success: () => {
            wx.setStorageSync('lastSeenVersion', latestVersion);
            if (callback) callback();
          }
        });
      } else {
        if (callback) callback();
      }
    } catch (e) {
      console.error('[UpdateNotes] error:', e);
      if (callback) callback();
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
