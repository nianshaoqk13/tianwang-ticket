const app = getApp();
Page({
  data: {
    tickets: [],
    loading: false,
    stats: { total: 0 },
  },

  onShow() { this.loadTickets(); },

  async loadTickets() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/tickets', data: { status: 'LINK_PENDING', page: 1, pageSize: 100 } });
      const d = res.data || {};
      const tickets = (d.list || d.data || []).map(t => ({
        ...t,
        statusText: '链路待恢复',
        typeText: { FAULT_REPAIR:'故障维修', REGULAR_MAINT:'定期维护', EMERGENCY:'紧急抢修', INSPECTION:'巡检', UPGRADE:'升级改造', NEW_BUILD:'新建建设', OTHER:'其他' }[t.type] || t.type,
        createdAtStr: t.createdAt ? t.createdAt.replace('T',' ').slice(0,16) : '',
      }));
      this.setData({ tickets, stats: { total: tickets.length } });
    } catch(e) { console.error('loadTickets error:', e); } finally { this.setData({ loading: false }); }
  },

  onTicketTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/ticket-detail/ticket-detail?id=' + id });
  },

  async onConfirmLink(e) {
    const id = e.currentTarget.dataset.id;
    const no = e.currentTarget.dataset.no;
    wx.showModal({
      title: '确认链路恢复',
      content: '确认工单 ' + no + ' 的链路已恢复？确认后工单将关闭。',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await app.request({ url: '/tickets/' + id + '/confirm-link', method: 'POST' });
          wx.showToast({ title: '链路已恢复', icon: 'success' });
          this.loadTickets();
        } catch(e) { console.error('onConfirmLink error:', e); }
      },
    });
  },
});