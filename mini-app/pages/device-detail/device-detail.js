const app = getApp();
const statusMap = { ONLINE: '在线', OFFLINE: '离线', FAULT: '故障', MAINTENANCE: '维护中', DECOMMISSIONED: '已停用' };
const statusColor = { ONLINE: '#67c23a', OFFLINE: '#909399', FAULT: '#f56c6c', MAINTENANCE: '#e6a23c', DECOMMISSIONED: '#909399' };

const FIELD_LABELS = {
  code: '编号', type: '类型', location: '位置', status: '状态',
  ipAddress: 'IP地址', manufacturer: '品牌', model: '型号', serialNumber: '序列号',
  cableMeters: '放线(米)', powerType: '搭电', meterNo: '表号',
  contactName: '联系人', contactPhone: '联系方式',
  poleInstalled: '立杆', remark: '备注', installDate: '安装日期',
  lastCheckAt: '最近巡检', address: '地址', categoryName: '设备分类',
  networkType: '网络类型', resolution: '分辨率', channelNo: '通道号',
  dvrName: '录像机', dvrIp: '录像机IP', ptzType: '云台类型',
  nightVision: '夜视', storageDays: '存储天数', supplier: '供应商',
  warrantyExpiry: '保修到期', buildingName: '所在建筑', floorLevel: '楼层',
  cameraAngle: '摄像头角度', coverageArea: '覆盖范围',
  installationType: '安装方式', altitude: '海拔(米)', region: '区域', project: '项目',
};
const SKIP = new Set(['id', 'name', 'longitude', 'latitude', 'createdAt', 'updatedAt', 'statusColor', 'statusText', 'categoryId', 'category', 'tickets', '_count']);

Page({
  data: { device: null, loading: false, fields: [], hasActiveTicket: false },

  onLoad(options) { if (options.id) { this.deviceId = options.id; this.loadDetail(); } },
  onShow() { if (this.deviceId) this.loadDetail(); },

  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/devices/' + this.deviceId });
      const d = res.data;
      d.statusText = statusMap[d.status] || d.status;
      d.statusColorVal = statusColor[d.status] || '#909399';

      // 动态构建字段列表
      const fields = [];
      for (const key of Object.keys(d)) {
        if (SKIP.has(key)) continue;
        let label = FIELD_LABELS[key];
        let value = d[key];
        if (value === null || value === undefined || value === '') continue;
        if (typeof value === 'object') continue;
        if (!label) label = key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());

        if (key === 'status') value = statusMap[value] || value;
        else if (key === 'poleInstalled') value = value ? '已立杆' : '未立杆';
        else if (key === 'installDate' || key === 'lastCheckAt' || key === 'warrantyExpiry') value = value ? value.split('T')[0] : '';
        else if (key === 'powerType') value = { open_meter: '开表', negotiate: '协商用电', other: '其他' }[value] || value;
        else if (key === 'cableMeters' || key === 'altitude') value = value + 'm';

        fields.push({ key, label, value: String(value), isStatus: key === 'status' });
      }

      // 分类名称
      if (d.category) {
        const catName = d.category.name || (d.category.region + ' - ' + (d.category.project || ''));
        if (catName) fields.splice(2, 0, { key: 'category', label: '设备分类', value: catName, isStatus: false });
      }

      const hasActiveTicket = d.tickets && d.tickets.length > 0;
      this.setData({ device: d, fields, hasActiveTicket });
    } catch(e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  goMap() {
    const d = this.data.device;
    if (!d.latitude) { wx.showToast({ title: '无坐标', icon: 'none' }); return; }
    wx.openLocation({ latitude: d.latitude, longitude: d.longitude, name: d.name, address: d.location || '', scale: 18 });
  },

  createTicket() {
    wx.navigateTo({ url: '/pages/ticket-create/ticket-create?deviceId=' + this.deviceId + '&deviceName=' + this.data.device.name });
  },

  editDevice() {
    wx.navigateTo({ url: '/pages/device-edit/device-edit?id=' + this.deviceId });
  },
});
