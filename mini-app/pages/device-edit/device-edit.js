const app = getApp();

const statusMap = {
  ONLINE: '在线', OFFLINE: '离线', FAULT: '故障',
  MAINTENANCE: '维护中', DECOMMISSIONED: '已停用',
};

const powerTypeOptions = [
  { label: '请选择', value: '' },
  { label: '开表', value: 'open_meter' },
  { label: '协商用电', value: 'negotiate' },
  { label: '其他', value: 'other' },
];

Page({
  data: {
    device: null,
    loading: false,
    saving: false,
    // 编辑字段
    form: {},
    powerTypeIndex: 0,
    powerTypeOptions: powerTypeOptions,
  },

  onLoad(options) {
    if (options.id) {
      this.deviceId = options.id;
      this.loadDevice();
    }
  },

  async loadDevice() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: '/devices/' + this.deviceId });
      const d = res.data;
      // 找到 powerType 的 index
      let ptIndex = 0;
      if (d.powerType) {
        const idx = powerTypeOptions.findIndex(o => o.value === d.powerType);
        if (idx >= 0) ptIndex = idx;
      }
      this.setData({
        device: d,
        form: {
          name: d.name || '',
          code: d.code || '',
          type: d.type || '',
          location: d.location || '',
          ipAddress: d.ipAddress || '',
          manufacturer: d.manufacturer || '',
          model: d.model || '',
          remark: d.remark || '',
          cableMeters: d.cableMeters || '',
          meterNo: d.meterNo || '',
          contactName: d.contactName || '',
          contactPhone: d.contactPhone || '',
          powerType: d.powerType || '',
          poleInstalled: d.poleInstalled || false,
        },
        powerTypeIndex: ptIndex,
      });
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onInputChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ ['form.' + field]: value });
  },

  onPowerTypeChange(e) {
    const idx = Number(e.detail.value);
    this.setData({
      powerTypeIndex: idx,
      'form.powerType': powerTypeOptions[idx].value,
    });
  },

  onPoleChange(e) {
    this.setData({ 'form.poleInstalled': e.detail.value });
  },

  async onSave() {
    if (this.data.saving) return;
    const f = this.data.form;
    if (!f.name) {
      wx.showToast({ title: '设备名称不能为空', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    try {
      const submit = { ...f };
      if (submit.cableMeters) submit.cableMeters = Number(submit.cableMeters);
      else delete submit.cableMeters;
      if (!submit.powerType) delete submit.powerType;
      await app.request({ url: '/devices/' + this.deviceId, method: 'PUT', data: submit });
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (e) {
      wx.showToast({ title: '保存失败: ' + (e.message || ''), icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  goMap() {
    const d = this.data.device;
    if (!d.latitude) { wx.showToast({ title: '无坐标', icon: 'none' }); return; }
    wx.openLocation({ latitude: d.latitude, longitude: d.longitude, name: d.name, address: d.location || '', scale: 18 });
  },
});
