const app = getApp();

const powerTypeOptions = [
  { label: '请选择搭电方式', value: '' },
  { label: '开表', value: 'open_meter' },
  { label: '协商用电', value: 'negotiate' },
  { label: '其他', value: 'other' },
];

const powerTypeLabels = { open_meter: '开表', negotiate: '协商用电', other: '其他' };

Page({
  data: {
    device: null,
    loading: false,
    saving: false,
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
      const res = await app.request({ url: "/devices/" + this.deviceId });
      const d = res.data;
      let ptIndex = 0;
      if (d.powerType) {
        const idx = powerTypeOptions.findIndex(o => o.value === d.powerType);
        if (idx >= 0) ptIndex = idx;
      }
      this.setData({
        device: d,
        form: {
          name: d.name || "",
          code: d.code || "",
          type: d.type || "",
          location: d.location || "",
          ipAddress: d.ipAddress || "",
          manufacturer: d.manufacturer || "",
          model: d.model || "",
          remark: d.remark || "",
          cableMeters: d.cableMeters || "",
          meterNo: d.meterNo || "",
          contactName: d.contactName || "",
          contactPhone: d.contactPhone || "",
          powerType: d.powerType || "",
          poleInstalled: d.poleInstalled || false,
        },
        powerTypeIndex: ptIndex,
      });
    } catch (e) {
      wx.showToast({ title: "加载失败", icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },

  onInputChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ ["form." + field]: value });
  },

  onPowerTypeChange(e) {
    const idx = Number(e.detail.value);
    const newType = powerTypeOptions[idx].value;
    const update = { powerTypeIndex: idx, "form.powerType": newType };
    // 切换搭电方式时，清理不相关的字段
    if (newType !== "open_meter") {
      update["form.meterNo"] = "";
    }
    if (newType !== "open_meter" && newType !== "negotiate") {
      update["form.contactName"] = "";
      update["form.contactPhone"] = "";
    }
    this.setData(update);
  },

  onPoleChange(e) {
    this.setData({ "form.poleInstalled": e.detail.value });
  },

  async onSave() {
    if (this.data.saving) return;
    const f = this.data.form;
    if (!f.name) {
      wx.showToast({ title: "设备名称不能为空", icon: "none" });
      return;
    }
    this.setData({ saving: true });
    try {
      const submit = { ...f };
      // 删除 code（后端不允许修改）
      delete submit.code;
      // Float 字段：空字符串转 null，有效值转数字
      if (submit.cableMeters === '' || submit.cableMeters === null || submit.cableMeters === undefined) { submit.cableMeters = null; }
      else { submit.cableMeters = Number(submit.cableMeters); }
      // 空字符串可选字段转 null
      ['powerType','manufacturer','model','remark','meterNo','contactName','contactPhone'].forEach(k => {
        if (submit[k] === '' || submit[k] === undefined) submit[k] = null;
      });
      // 搭电方式相关字段清理
      if (!submit.powerType) { submit.meterNo = null; submit.contactName = null; submit.contactPhone = null; }
      else if (submit.powerType !== "open_meter") { submit.meterNo = null; }
      if (submit.powerType !== "open_meter" && submit.powerType !== "negotiate") {
        submit.contactName = null;
        submit.contactPhone = null;
      }
      await app.request({ url: "/devices/" + this.deviceId, method: "PUT", data: submit });
      wx.showToast({ title: "保存成功", icon: "success" });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (e) {
      wx.showToast({ title: "保存失败", icon: "none" });
    } finally {
      this.setData({ saving: false });
    }
  },

  goMap() {
    const d = this.data.device;
    if (!d.latitude) { wx.showToast({ title: "无坐标", icon: "none" }); return; }
    wx.openLocation({ latitude: d.latitude, longitude: d.longitude, name: d.name, address: d.location || "", scale: 18 });
  },
});