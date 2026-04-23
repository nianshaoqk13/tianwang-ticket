const app = getApp();
const statusMap = { ONLINE: "在线", OFFLINE: "待新建", FAULT: "故障", MAINTENANCE: "维护中", DECOMMISSIONED: "已停用" };
const statusColor = { ONLINE: "#67c23a", OFFLINE: "#909399", FAULT: "#f56c6c", MAINTENANCE: "#e6a23c", DECOMMISSIONED: "#909399" };

// 基础信息字段
const BASE_FIELDS = {
  code: "编号", type: "类型", location: "位置", status: "状态",
  ipAddress: "IP地址", manufacturer: "品牌", model: "型号",
  installDate: "安装日期", lastCheckAt: "最近巡检", categoryName: "设备分类",
  remark: "备注",
};

// 搭电方式文本
const PT_TEXT = { open_meter: "开表", negotiate: "协商用电", other: "其他" };

const SKIP = new Set(["id", "name", "longitude", "latitude", "createdAt", "updatedAt",
  "statusColor", "statusText", "statusColorVal", "statusText",
  "categoryId", "category", "tickets", "_count",
  "cableMeters", "powerType", "meterNo", "contactName", "contactPhone", "poleInstalled"]);

Page({
  data: { device: null, loading: false, baseFields: [], buildFields: [], showBuildInfo: false, hasActiveTicket: false },

  onLoad(options) { if (options.id) { this.deviceId = options.id; this.loadDetail(); } },
  onShow() { if (this.deviceId) this.loadDetail(); },

  async loadDetail() {
    this.setData({ loading: true });
    try {
      const res = await app.request({ url: "/devices/" + this.deviceId });
      const d = res.data;
      d.statusText = statusMap[d.status] || d.status;
      d.statusColorVal = statusColor[d.status] || "#909399";

      // 基础字段
      const baseFields = [];
      for (const key of Object.keys(d)) {
        if (SKIP.has(key)) continue;
        let label = BASE_FIELDS[key];
        let value = d[key];
        if (value === null || value === undefined || value === "") continue;
        if (typeof value === "object") continue;
        if (!label) label = key.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase());
        if (key === "status") value = statusMap[value] || value;
        else if (key === "installDate" || key === "lastCheckAt") value = value ? value.split("T")[0] : "";
        baseFields.push({ key, label, value: String(value), isStatus: key === "status" });
      }

      // 设备分类
      if (d.category) {
        const catName = d.category.name || (d.category.region + " - " + (d.category.project || ""));
        if (catName) baseFields.splice(2, 0, { key: "category", label: "设备分类", value: catName, isStatus: false });
      }

      // 搭电相关字段（条件显示）
      const buildFields = [];
      if (d.cableMeters) buildFields.push({ key: "cableMeters", label: "放线(米)", value: d.cableMeters + "m" });
      if (d.powerType) buildFields.push({ key: "powerType", label: "搭电方式", value: PT_TEXT[d.powerType] || d.powerType });
      if (d.powerType === "open_meter" && d.meterNo) buildFields.push({ key: "meterNo", label: "表号", value: d.meterNo });
      if ((d.powerType === "open_meter" || d.powerType === "negotiate") && d.contactName) buildFields.push({ key: "contactName", label: "联系人", value: d.contactName });
      if ((d.powerType === "open_meter" || d.powerType === "negotiate") && d.contactPhone) buildFields.push({ key: "contactPhone", label: "联系方式", value: d.contactPhone });
      if (d.poleInstalled) buildFields.push({ key: "poleInstalled", label: "立杆", value: "已立杆" });

      const hasActiveTicket = d.tickets && d.tickets.length > 0;
      this.setData({ device: d, baseFields, buildFields, showBuildInfo: buildFields.length > 0, hasActiveTicket });
    } catch(e) {
      wx.showToast({ title: "加载失败", icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },

  goMap() {
    const d = this.data.device;
    if (!d.latitude) { wx.showToast({ title: "无坐标", icon: "none" }); return; }
    wx.openLocation({ latitude: d.latitude, longitude: d.longitude, name: d.name, address: d.location || "", scale: 18 });
  },
  createTicket() {
    wx.navigateTo({ url: "/pages/ticket-create/ticket-create?deviceId=" + this.deviceId + "&deviceName=" + this.data.device.name });
  },
  editDevice() {
    wx.navigateTo({ url: "/pages/device-edit/device-edit?id=" + this.deviceId });
  },
});