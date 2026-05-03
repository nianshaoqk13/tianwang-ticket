const API_BASE = 'https://yxtx.cxnnn.cn/api';
const CURRENT_VERSION = '3.2.32';

App({
  globalData: {
    token: '',
    userInfo: null,
    API_BASE,
  },

  // 更新日志 —— 每次发版在这里写更新内容，只显示一次
  updateNotes: {
    '3.2.32': '1. 修复照片编辑页面不显示原图的问题 2. 编辑已完成步骤不再影响今日数据统计',
    '3.2.31': '1. 照片标注：拍照后可涂鸦标注，圈画重点位置 2. 支臂优化：法兰类型改为球机/90度双/180度双/270度三 3. 支臂自适应：选法兰类型后自动显示对应数量的支臂输入',
    '3.2.24': '1. 法兰类型移到支臂上面 2. 新增球机法兰选项 3. 支臂数量根据法兰类型自动变化',
  },

  onLaunch() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    if (token) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
    }

    // 版本变更时强制清除数据缓存（保留 token/userInfo/lastSeenVersion）
    this._clearStaleCache();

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
            content: this.updateNotes[CURRENT_VERSION] || '新版本已就绪，重启后生效',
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

  onShow() {
    // 每次回到前台都检查是否有新版本（解决旧版本缓存问题）
    if (wx.canIUse('getUpdateManager')) {
      const um = wx.getUpdateManager();
      um.onCheckForUpdate((res) => {
        if (res.hasUpdate) {
          console.log('[Update] onShow: 发现新版本');
          um.onUpdateReady(() => {
            const note = this.updateNotes[CURRENT_VERSION] || '本次更新包含功能优化';
            wx.showModal({
              title: '🆕 v' + CURRENT_VERSION + ' 已就绪',
              content: note,
              confirmText: '立即重启',
              cancelText: '稍后',
              success: (r) => { if (r.confirm) um.applyUpdate(); },
            });
          });
          um.onUpdateFailed(() => { console.warn('[Update] onShow: 更新下载失败'); });
        }
      });
    }
  },

  _clearStaleCache() {
    try {
      const lastVersion = wx.getStorageSync('_appVersion');
      if (lastVersion && lastVersion !== CURRENT_VERSION) {
        console.log('[Cache] 版本变更 ' + lastVersion + ' → ' + CURRENT_VERSION + '，清除数据缓存');
        // 清除所有 pending_complete_ 缓存（拍照暂存）
        const info = wx.getStorageInfoSync();
        for (const key of (info.keys || [])) {
          if (key.startsWith('pending_complete_') || key.startsWith('ticket_cache_') || key.startsWith('map_cache')) {
            wx.removeStorageSync(key);
          }
        }
      }
      wx.setStorageSync('_appVersion', CURRENT_VERSION);
    } catch (e) {
      console.error('[Cache] 清除缓存失败:', e);
    }
  },

  _checkUpdateNotes(callback) {
    try {
      const lastSeen = wx.getStorageSync('lastSeenVersion');
      console.log('[UpdateNotes] current:', CURRENT_VERSION, 'lastSeen:', lastSeen);
      if (lastSeen !== CURRENT_VERSION) {
        const note = this.updateNotes[CURRENT_VERSION] || '本次更新包含功能优化';
        wx.showModal({
          title: '🆕 v' + CURRENT_VERSION + ' 更新内容',
          content: note,
          showCancel: false,
          confirmText: '知道了',
          success: () => {
            wx.setStorageSync('lastSeenVersion', CURRENT_VERSION);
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
