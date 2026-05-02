# 天网工单系统 - 项目知识库
> 最后更新: 2026-04-23 23:23

## 项目概述
天网工单系统，包含Web管理端（Vue3+ElementPlus）、后端API（NestJS+Prisma+SQLite）、微信小程序（原生）。

## 服务器
- IP: 119.91.254.218
- 项目路径: `/opt/tianwang-ticket/`
- API端口: 3000 (pm2管理, 进程名 `tianwang-api`)
- 数据库: SQLite (`server/prisma/dev.db`)

## 目录结构
```
/opt/tianwang-ticket/
├── server/                    # NestJS后端
│   ├── src/
│   │   ├── inventory/         # 库存模块 (物料/出入库/调拨/领用)
│   │   ├── expense/           # 报销模块
│   │   ├── tickets/           # 工单模块
│   │   ├── reports/           # 报表模块 (含CSV导出)
│   │   ├── auth/              # 认证模块
│   │   ├── users/             # 用户模块
│   │   ├── devices/           # 设备模块
│   │   ├── dashboard/         # 仪表盘
│   │   ├── common/            # PrismaService, guards, middleware
│   │   └── app.module.ts      # 根模块
│   └── prisma/
│       ├── schema.prisma      # 数据模型定义
│       └── dev.db             # SQLite数据库
├── web-admin/                 # Vue3前端
│   └── src/
│       ├── api/index.ts       # 所有API方法 (集中定义)
│       ├── api/request.ts     # axios封装 (baseURL: /api)
│       ├── views/
│       │   ├── inventory/     # 库存页面 (Items/Transactions/Requisitions/Transfers/Stocktaking)
│       │   ├── expenses/      # 报销页面 (List/Create/Detail)
│       │   ├── tickets/       # 工单页面 (List/Detail/Create)
│       │   ├── reports/       # 报表页面 (Tickets/Employees)
│       │   ├── dashboard/     # 仪表盘
│       │   ├── devices/       # 设备管理
│       │   ├── users/         # 用户管理
│       │   └── settings/      # 系统设置
│       ├── stores/            # Pinia状态 (user store)
│       └── router/            # Vue Router
├── mini-app/                  # 微信小程序
│   └── pages/
│       ├── ticket-detail/     # 工单详情 (含备件使用)
│       ├── ticket-steps/      # 建设步骤 (4步流程+水印拍照)
│       ├── ticket-list/       # 工单列表
│       ├── my-stock/          # 个人库存
│       ├── inv-ops/           # 库存操作
│       ├── inventory-list/    # 库存列表
│       ├── inventory-check/   # 盘点
│       ├── inventory-return/  # 退还
│       ├── req-approve/       # 领用审批
│       ├── transfer-approve/  # 调拨审批
│       ├── device-*/          # 设备管理
│       ├── expense-*/         # 报销管理
│       ├── map/               # 地图
│       ├── profile/           # 个人中心
│       └── login/             # 登录
└── scripts/                   # 部署脚本
```

## 编译部署命令
```bash
# 后端编译+重启
cd /opt/tianwang-ticket/server && ./node_modules/.bin/tsc && pm2 restart tianwang-api

# 前端编译
cd /opt/tianwang-ticket/web-admin && npm run build
chmod -R 755 /opt/tianwang-ticket/web-admin/dist
find /opt/tianwang-ticket/web-admin/dist -type f -exec chmod 644 {} \;

# 小程序打包
cd /opt/tianwang-ticket && tar czf mini-app-$(date +%Y%m%d%H%M).tar.gz -C mini-app .

# Git提交
cd /opt/tianwang-ticket && git add -A && git commit -m "xxx"
```

## API设计模式

### 认证
- JWT Bearer Token
- 守卫: `JwtAuthGuard` (`@UseGuards(JwtAuthGuard)`)
- Token存储: 前端 `localStorage.getItem('token')`

### 分页
```typescript
// 请求参数
{ page: 1, pageSize: 20, ...filters }

// 返回格式
{ code: 0, data: { list: [], total: 100, page: 1, pageSize: 20 } }
```

### 筛选
- 通过URL query传递: `?status=xxx&type=xxx&startDate=xxx&endDate=xxx`
- 后端用 `@Query() q: any` 接收

### CSV导出
```typescript
// Controller
@Get('xxx/export')
async export(@Res() res: Response, @Query() q: any) {
  const csv = await this.svc.exportCsv(q);
  const filename = '导出_' + dayjs().format('YYYYMMDDHHmm') + '.csv';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(filename));
  res.send('\uFEFF' + csv);  // BOM前缀保证Excel正确识别中文
}

// 前端调用
window.open('/api/xxx/export?' + query, '_blank');
```

### Service层CSV生成
```typescript
const header = '列1,列2,列3';
const rows = list.map(r => [
  r.field1, r.field2, (r.field3 || '').replace(/"/g, '""')
].map(v => '"' + String(v) + '"').join(','));
return [header, ...rows].join('\n');
```

## Prisma数据模型 (核心)

### 库存相关
- `InventoryItem` — 物料 (code, name, category, specification, unit, stockQty, minQty, price, location)
- `InventoryTransaction` — 出入库记录 (itemId, type, quantity, beforeQty, afterQty, operatorId, technicianId, ticketId, serialNo, remark)
  - type: INBOUND/OUTBOUND/RETURN/USE/ADJUST/TRANSFER_OUT/TRANSFER_IN
- `InventoryTransfer` — 调拨 (itemId, quantity, fromLocation, toLocation, toUserId, requesterId, approverId, status)
  - status: PENDING/APPROVED/COMPLETED/REJECTED/CANCELLED
- `Requisition` — 领用/退还申请 (type, requesterId, approverId, status, rejectReason)
  - type: REQUISITION/RETURN
  - status: PENDING/APPROVED/REJECTED
- `RequisitionItem` — 申请明细 (requisitionId, itemId, quantity, approvedQty)
- `TechnicianInventory` — 师傅个人库存 (itemId, userId, quantity)

### 报销相关
- `ExpenseClaim` — 报销单 (claimNo, title, totalAmount, creatorId, approverId, status)
  - status: DRAFT/SUBMITTED/APPROVED/REJECTED/PAID/CANCELLED
- `ExpenseItem` — 费用明细 (claimId, category, amount, expenseDate, description)

### 工单相关
- `Ticket` — 工单 (ticketNo, title, type, priority, status, creatorId, assigneeId, deviceId, currentStep)
  - type: FAULT_REPAIR/REGULAR_MAINT/EMERGENCY/INSPECTION/UPGRADE/NEW_BUILD/OTHER
  - priority: LOW/NORMAL/HIGH/URGENT
  - status: PENDING/ASSIGNED/IN_PROGRESS/PENDING_REVIEW/COMPLETED/CLOSED/REOPENED

## 前端开发规范

### Vue页面标准结构
```vue
<template>
  <div>
    <el-card style="margin-bottom: 16px">
      <el-form inline>
        <!-- 筛选项 -->
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
          <el-button type="success" @click="handleExport">导出</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card>
      <el-table :data="list" v-loading="loading" empty-text="暂无数据">
        <!-- 列 -->
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize"
          :total="total" :page-sizes="[10,20,50,100]"
          layout="total, sizes, prev, pager, next" @change="loadData" />
      </div>
    </el-card>
  </div>
</template>
```

### 状态/类型显示
```vue
<el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
```

### API方法定义 (api/index.ts)
```typescript
export const xxxApi = {
  list: (params?: any) => apiGet('/xxx', params),
  exportCsv: (params?: any) => {
    const q = new URLSearchParams(params || {}).toString();
    window.open('/api/xxx/export' + (q ? '?' + q : ''), '_blank');
  },
};
```

## 小程序开发注意事项

### 事件处理
- `catchtap=""` 空字符串在部分微信版本不可靠 → 用 `catchtap="noop"` + 定义 `noop() {}`
- 弹窗overlay用 `bindtap="hidePicker"`, 内容面板用 `catchtap="noop"` 阻止冒泡

### 数据绑定
- `onShow()` 中重新获取 `app.globalData`，切换tab后数据可能丢失
- 图片URL需要拼接baseURL前缀

### 搜索式UI模式 (推荐)
```wxml
<view class="search-wrap">
  <input placeholder="搜索" value="{{keyword}}" bindinput="onSearch" focus="{{showPanel}}" />
</view>
<scroll-view scroll-y class="result-list">
  <view wx:for="{{filteredList}}" wx:key="id" bindtap="onSelect" data-idx="{{index}}">
    {{item.name}}
  </view>
</scroll-view>
<view wx:if="{{selected.length > 0}}" class="selected-section">
  <view wx:for="{{selected}}" wx:key="id">
    <text>{{item.name}}</text>
    <view bindtap="decrease" data-idx="{{index}}">−</view>
    <input value="{{item.qty}}" />
    <view bindtap="increase" data-idx="{{index}}">+</view>
    <text bindtap="remove" data-idx="{{index}}">✕</text>
  </view>
</view>
```

## 权限系统
- 角色: ADMIN/MANAGER/TECHNICIAN/VIEWER
- 库存操作权限: `permissions.inventoryRequisition` (角色数组)
- 报销审批权限: `permissions.expenseApprove` (角色数组)
- 配置存储: `SystemConfig` 表, key='permissions'

## 常用操作
- 查看API文档: `http://119.91.254.218:3000/api/docs`
- 查看日志: `pm2 logs tianwang-api`
- 重启服务: `pm2 restart tianwang-api`
- 数据库查看: `cd /opt/tianwang-ticket/server && npx prisma studio`


## 小程序发布流程（重要！）

**永远使用 `upload-miniapp.sh`，不要用 `deploy-miniapp.sh`！**

- `scripts/upload-miniapp.sh` — **正确**：直接上传到微信小程序平台，用户刷新后台即可看到新版本
- `scripts/deploy-miniapp.sh` — **仅打包**：只生成 tar.gz 下载包，需要手动导入

### 上传命令
```bash
cd /opt/tianwang-ticket && bash scripts/upload-miniapp.sh [版本号] [描述]
```
- 不传版本号：自动从 project.config.json 读取并在末位 +1
- 示例: `bash scripts/upload-miniapp.sh 1.3.2 "修复拍照水印"`

### 上传流程
1. 自动递增版本号（project.config.json）
2. 清理 CRLF
3. WXML 标签平衡检查 + JS 语法检查
4. 用 `miniprogram-ci` 上传代码到微信平台
5. 生成体验版二维码

### 关键配置
- AppID: `wx7dfb1f347ecbb518`
- 私钥: `/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key`
- miniprogram-ci: 全局安装在 `/usr/local/bin/miniprogram-ci`

### 体验版二维码
- 上传后自动生成: `http://yxtx.cxnnn.cn/uploads/mini-app-trial-{版本号}.png`
- 最新二维码: `http://yxtx.cxnnn.cn/uploads/mini-app-trial-latest.png`

### 提交审核
```bash
node /opt/tianwang-ticket/scripts/submit-review.js [版本号] [描述]
```
