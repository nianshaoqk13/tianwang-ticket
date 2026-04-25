# 天网工单系统 - Agent 交接文档

> 📅 更新时间：2026-04-25 21:22
> 🔧 本次 session：21:07 ~ 21:22 GMT+8

---

## 本次 session 新增功能

### 1. 小程序地图性能优化
- `_boundsChangedEnough()` — 视口移动不足 25% 时跳过请求
- `_loadMarkers(forceShowLoading)` — 只有首次/主动操作才显示 loading
- `_loadSeq` 竞态保护 — 快速拖动时丢弃过期响应
- `onRegionChange` debounce 500ms + 从 e.region 直接更新 bounds

### 2. 区域/项目选择自动居中
- `onAreaChange`/`onProjectChange` 重置 `_mapCentered = false`
- 选区域后地图自动飞到设备分布中心

### 3. 地图面板不自动消失
- `onRegionChange` 检测面板打开时直接 return，不触发重载
- 解决点击 marker 后地图动画触发 region change 关闭面板的问题

### 4. 地图滑动更流畅
- 从 e.region 事件数据直接更新 bounds，省去 getRegion 异步调用
- 减少一次异步请求，滑动响应更快更一致

---

## 定时任务
| 任务 | 时间 |
|------|------|
| 天网早报 | 每天 10:00 |
| 天网晚报 | 每天 18:00 |
| 天网月报 | 每月 28-31 日 18:30 |
| 数据库备份 | 每天 03:00 |

## Git HEAD
`76b9c77`
