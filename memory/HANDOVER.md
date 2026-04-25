# 天网工单系统 - Agent 交接文档

> 📅 更新时间：2026-04-25 21:57
> 🔧 本次 session：21:07 ~ 21:57 GMT+8

---

## 本次 session 新增功能

### 1. 小程序地图性能优化
- `_boundsChangedEnough()` — 视口移动不足 25% 时跳过请求
- `_loadMarkers(forceShowLoading)` — 只有首次/主动操作才显示 loading
- `_loadSeq` 竞态保护 — 快速拖动时丢弃过期响应
- `onRegionChange` 从 e.region 直接更新 bounds，省去 getRegion 异步

### 2. 区域/项目选择自动居中
- 选区域/项目后地图自动飞到设备分布中心

### 3. 地图面板不自动消失
- onRegionChange + _loadMarkers 面板打开时跳过重载
- 面板只在用户主动操作时关闭

### 4. 建设工单直进步骤
- NEW_BUILD ASSIGNED 状态显示「进入建设步骤」
- 点击自动调 start API + 跳转步骤页

### 5. 水印修复
- wx.loadFontFace 加载系统中文字体，修复乱码
- 4 个页面统一 5 行前缀格式：设备名称/时间/经纬度/地址/操作人
- 保留完整设备名（含 DX 前缀和编号）

### 6. 关键经验教训
- Canvas 2D sans-serif 不支持中文 → wx.loadFontFace
- JS `a + fn(x) || —` 优先级 bug → `a + (fn(x) || —)`
- 用户要求：不自动上传体验版、保留完整设备名、水印带前缀

---

## 定时任务
| 任务 | 时间 |
|------|------|
| 天网早报 | 每天 10:00 |
| 天网晚报 | 每天 18:00 |
| 天网月报 | 每月 28-31 日 18:30 |
| 数据库备份 | 每天 03:00 |

## Git HEAD
`2d5be42`
