import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { wgs84ToGcj02, bd09ToGcj02 } from '../common/coord.util';

@Injectable()
export class DevicesService {
  private readonly logger = new Logger(DevicesService.name);

  constructor(private prisma: PrismaService) {}

  async list(query: any) {
    const { page = 1, pageSize = 50, keyword, status, categoryId } = query;
    const where: any = {};
    if (status) where.status = status;
    if (categoryId) where.categoryId = categoryId;
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { code: { contains: keyword, mode: 'insensitive' } },
        { location: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.device.findMany({
        where, skip, take: Number(pageSize), orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { id: true, name: true, parentId: true } },
          _count: { select: { tickets: true } },
        },
      }),
      this.prisma.device.count({ where }),
    ]);
    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  async detail(id: string) {
    return this.prisma.device.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, parentId: true } },
        tickets: { take: 20, orderBy: { createdAt: 'desc' }, select: { id: true, ticketNo: true, title: true, status: true, priority: true, type: true, createdAt: true, assignee: { select: { realName: true } } } },
        _count: { select: { tickets: true } },
      },
    });
  }

  async create(data: any) {
    return this.prisma.device.create({
      data: {
        code: data.code, name: data.name, type: data.type, categoryId: data.categoryId || null,
        location: data.location || '', longitude: data.longitude, latitude: data.latitude,
        ipAddress: data.ipAddress, manufacturer: data.manufacturer, model: data.model,
        installDate: data.installDate ? new Date(data.installDate) : undefined,
        remark: data.remark,
        referencePhoto: data.referencePhoto || null, powerPhoto: data.powerPhoto || null,
      },
    });
  }

  async update(id: string, data: any) {
    const updateData: any = {};
    const fields = ['name', 'type', 'categoryId', 'location', 'longitude', 'latitude', 'ipAddress',
      'manufacturer', 'model', 'remark', 'cableMeters', 'powerType', 'meterNo',
      'contactName', 'contactPhone', 'poleInstalled', 'status', 'referencePhoto', 'powerPhoto'];
    const floatFields = new Set(['cableMeters', 'longitude', 'latitude']);
    fields.forEach(f => {
      if (data[f] !== undefined) {
        let val = data[f];
        // Float 字段：空字符串转 null，有效值转数字
        if (floatFields.has(f)) {
          if (val === '' || val === null || val === undefined) { val = null; }
          else { val = Number(val); if (isNaN(val)) val = null; }
        }
        // String 字段：空字符串转 null（可选字段）
        if (typeof val === 'string' && val === '' && ['powerType','manufacturer','model','remark','meterNo','contactName','contactPhone'].includes(f)) {
          val = null;
        }
        updateData[f] = val;
      }
    });
    if (data.installDate) updateData.installDate = new Date(data.installDate);
    return this.prisma.device.update({ where: { id }, data: updateData });
  }

  async delete(id: string) {
    const activeTickets = await this.prisma.ticket.count({
      where: {
        deviceId: id,
        status: { in: ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW', 'REOPENED'] },
      },
    });
    if (activeTickets > 0) {
      throw new Error(`该设备有 ${activeTickets} 个未完成工单，无法删除`);
    }
    return this.prisma.device.delete({ where: { id } });
  }

  async stats() {
    const [total, online, offline, fault, maintenance] = await Promise.all([
      this.prisma.device.count(),
      this.prisma.device.count({ where: { status: 'ONLINE' } }),
      this.prisma.device.count({ where: { status: 'OFFLINE' } }),
      this.prisma.device.count({ where: { status: 'FAULT' } }),
      this.prisma.device.count({ where: { status: 'MAINTENANCE' } }),
    ]);
    return { total, online, offline, fault, maintenance };
  }

  async mapDevices(keyword?: string, status?: string, categoryId?: string, lightweight?: string) {
    const where: any = { latitude: { not: null }, longitude: { not: null } };
    if (status) {
      if (status === 'OFFLINE') {
        where.status = { in: ['OFFLINE', 'MAINTENANCE'] };
      } else {
        where.status = status;
      }
    }
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { code: { contains: keyword, mode: 'insensitive' } },
        { location: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    if (categoryId) {
      const cat = await this.prisma.deviceCategory.findUnique({ where: { id: categoryId }, select: { level: true } });
      if (cat && cat.level === 1) {
        const children = await this.prisma.deviceCategory.findMany({ where: { parentId: categoryId }, select: { id: true } });
        where.categoryId = { in: [categoryId, ...children.map(c => c.id)] };
      } else {
        where.categoryId = categoryId;
      }
    }

    // Lightweight mode: server-side grid clustering for performance
    if (lightweight === '1') {
      const rawDevices = await this.prisma.device.findMany({
        where,
        select: {
          id: true, code: true, name: true, type: true, status: true,
          longitude: true, latitude: true, location: true,
          tickets: {
            where: { type: 'NEW_BUILD', status: { notIn: ['CLOSED', 'COMPLETED'] } },
            select: { currentStep: true },
            take: 1,
          },
        },
      });
      // 扁平化 currentStep
      for (const d of rawDevices as any[]) {
        if (d.tickets && d.tickets.length > 0) {
          d.currentStep = d.tickets[0].currentStep;
        }
        delete d.tickets;
      }

      // Grid clustering: ~500m grid
      const GRID_SIZE = 0.0005;  // ~50m grid，仅极近距离聚合
      const MAX_MARKERS = 5000;  // 基本关闭聚合
      if (rawDevices.length <= MAX_MARKERS) {
        return rawDevices;
      }

      // Build grid
      const grid = new Map<string, any[]>();
      for (const d of rawDevices) {
        const lat = Number(d.latitude);
        const lng = Number(d.longitude);
        if (!lat || !lng) continue;
        const key = Math.floor(lat / GRID_SIZE) + '_' + Math.floor(lng / GRID_SIZE);
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key)!.push(d);
      }

      const result: any[] = [];
      for (const [key, items] of grid) {
        if (items.length === 1) {
          result.push(items[0]);
        } else {
          const avgLat = items.reduce((s: number, d: any) => s + Number(d.latitude), 0) / items.length;
          const avgLng = items.reduce((s: number, d: any) => s + Number(d.longitude), 0) / items.length;
          const hasFault = items.some((d: any) => d.status === 'FAULT');
          const allOffline = items.every((d: any) => d.status === 'OFFLINE' || d.status === 'MAINTENANCE');
          result.push({
            _cluster: true,
            _count: items.length,
            _devices: items,
            id: 'cluster_' + key,
            name: items[0].location || items[0].name,
            status: hasFault ? 'CLUSTER_FAULT' : allOffline ? 'CLUSTER_OFFLINE' : 'CLUSTER',
            latitude: avgLat,
            longitude: avgLng,
          });
        }
      }
      return result;
    }

    const devices = await this.prisma.device.findMany({
      where,
      select: {
        id: true, code: true, name: true, type: true, location: true, status: true,
        longitude: true, latitude: true, ipAddress: true,
        manufacturer: true, model: true, remark: true,
        cableMeters: true, powerType: true, meterNo: true,
        contactName: true, contactPhone: true, poleInstalled: true,
        referencePhoto: true, powerPhoto: true,
        installDate: true, createdAt: true,
        category: { select: { name: true } },
        tickets: {
          where: { status: { in: ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW', 'REOPENED'] } },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, status: true, type: true, ticketNo: true, title: true, priority: true, currentStep: true },
        },
      },
    });
    // 扁平化 currentStep（与 lightweight 模式一致）
    for (const d of devices as any[]) {
      if (d.tickets && d.tickets.length > 0) {
        d.currentStep = d.tickets[0].currentStep;
      }
    }
    return devices;
  }

  async search(keyword: string) {
    if (!keyword) return [];
    return this.prisma.device.findMany({
      where: { OR: [
        { name: { contains: keyword, mode: 'insensitive' } },
        { code: { contains: keyword, mode: 'insensitive' } },
      ]},
      select: { id: true, code: true, name: true, location: true, longitude: true, latitude: true, status: true },
      take: 20,
    });
  }

  // ========== 设备状态自动联动 ==========
  async syncDeviceStatus(deviceId: string) {
    if (!deviceId) return;
    const activeTicket = await this.prisma.ticket.findFirst({
      where: {
        deviceId,
        status: { in: ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW', 'REOPENED'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    let newStatus = 'ONLINE';
    if (activeTicket) {
      if (activeTicket.assigneeId && ['ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW'].includes(activeTicket.status)) {
        newStatus = 'MAINTENANCE';
      } else {
        newStatus = 'FAULT';
      }
    }

    await this.prisma.device.update({
      where: { id: deviceId },
      data: { status: newStatus as any },
    });

    this.logger.log(`设备 ${deviceId} 状态同步为: ${newStatus}`);
  }

  // ========== CSV 导入 ==========
  // 解析 CSV：支持引号内的换行符
  private parseCsvRows(csvContent: string): string[][] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < csvContent.length; i++) {
      const ch = csvContent[i];
      if (inQuotes) {
        if (ch === '"') {
          // 双引号转义: "" -> "
          if (i + 1 < csvContent.length && csvContent[i + 1] === '"') {
            currentField += '"';
            i++; // 跳过下一个引号
          } else {
            inQuotes = false;
          }
        } else {
          currentField += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          currentRow.push(currentField);
          currentField = '';
        } else if (ch === '\n' || ch === '\r') {
          // 行结束
          if (ch === '\r' && i + 1 < csvContent.length && csvContent[i + 1] === '\n') {
            i++; // 跳过 \n
          }
          currentRow.push(currentField);
          currentField = '';
          if (currentRow.some(f => f.trim())) {
            rows.push(currentRow);
          }
          currentRow = [];
        } else {
          currentField += ch;
        }
      }
    }
    // 最后一个字段/行
    currentRow.push(currentField);
    if (currentRow.some(f => f.trim())) {
      rows.push(currentRow);
    }
    return rows;
  }

  async importCsv(csvContent: string) {
    const rows = this.parseCsvRows(csvContent);
    if (rows.length < 2) throw new Error('CSV 文件为空或只有表头');

    const header = rows[0].map(h => h.trim().toLowerCase());
    const codeIdx = header.findIndex(h => h.includes('编号') || h === 'code');
    const nameIdx = header.findIndex(h => h.includes('名称') || h === 'name');
    const lngIdx = header.findIndex(h => h.includes('经度') || h === 'longitude' || h === 'lng');
    const latIdx = header.findIndex(h => h.includes('纬度') || h === 'latitude' || h === 'lat');
    const locationIdx = header.findIndex(h => h.includes('位置') || h === 'location');
    const typeIdx = header.findIndex(h => h.includes('类型') || h === 'type');
    const regionIdx = header.findIndex(h => h === '区域' || h.includes('地区') || h === 'region');
    const categoryIdx = header.findIndex(h => h === '设备分类' || h.includes('项目') || h === 'category');

    if (codeIdx === -1 || nameIdx === -1 || lngIdx === -1 || latIdx === -1) {
      throw new Error('CSV 必须包含: 设备编号/编码、设备名称、经度/longitude、纬度/latitude');
    }

    // 预加载所有分类用于名称匹配
    const allCategories = await this.prisma.deviceCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true, parentId: true, level: true },
    });

    // 构建区域名称→{id, children: {项目名→id}} 的映射
    const regionMap: Record<string, { id: string; children: Record<string, string> }> = {};
    for (const cat of allCategories) {
      if (cat.level === 1) {
        regionMap[cat.name] = { id: cat.id, children: {} };
      }
    }
    for (const cat of allCategories) {
      if (cat.level === 2 && cat.parentId) {
        const parentRegion = Object.keys(regionMap).find(k => regionMap[k].id === cat.parentId);
        if (parentRegion) {
          regionMap[parentRegion].children[cat.name] = cat.id;
        }
      }
    }

    this.logger.log(`CSV 导入: 解析到 ${rows.length - 1} 条数据, 区域/分类列: region=${regionIdx}, category=${categoryIdx}`);
    this.logger.log(`可用区域: ${Object.keys(regionMap).join(', ')}`);

    let success = 0, failed = 0;
    const errors: string[] = [];

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      const code = (cols[codeIdx] || '').trim();
      const name = (cols[nameIdx] || '').trim();
      const rawLng = this.parseCoordinate((cols[lngIdx] || '').trim());
      const rawLat = this.parseCoordinate((cols[latIdx] || '').trim());

      if (rawLng === null || rawLat === null) { failed++; errors.push(`第${i + 1}行: 经纬度无效`); continue; }

      // 检测坐标来源
      const coordSource = (cols[header.length - 1] || header.length > 6 ? (cols[6] || '') : '').trim().toLowerCase();
      let longitude: number, latitude: number;
      if (coordSource === 'bd09' || coordSource === '百度') {
        [longitude, latitude] = bd09ToGcj02(rawLng, rawLat);
      } else if (coordSource === 'gcj02' || coordSource === '高德' || coordSource === '腾讯') {
        longitude = rawLng; latitude = rawLat;
      } else {
        // 默认当 WGS-84（GPS原始坐标）
        [longitude, latitude] = wgs84ToGcj02(rawLng, rawLat);
      }

      if (!code || !name) { failed++; errors.push(`第${i + 1}行: 缺少编号或名称`); continue; }
      if (isNaN(longitude) || isNaN(latitude)) { failed++; errors.push(`第${i + 1}行: 经纬度无效`); continue; }

      // 匹配区域和分类
      let categoryId: string | null = null;
      const regionName = regionIdx >= 0 ? (cols[regionIdx] || '').trim() : '';
      const categoryName = categoryIdx >= 0 ? (cols[categoryIdx] || '').trim() : '';
      if (regionName && categoryName) {
        // 区域 + 设备分类: 找到匹配的二级分类
        const region = regionMap[regionName];
        if (region && region.children[categoryName]) {
          categoryId = region.children[categoryName];
        } else if (region) {
          this.logger.warn(`第${i + 1}行: 区域 "${regionName}" 下未找到分类 "${categoryName}"`);
        } else {
          this.logger.warn(`第${i + 1}行: 未找到区域 "${regionName}"`);
        }
      } else if (regionName) {
        // 只填了区域: 找到该区域下的第一个项目
        const region = regionMap[regionName];
        if (region) {
          const firstChild = Object.values(region.children)[0];
          if (firstChild) categoryId = firstChild;
        }
      }

      try {
        const existing = await this.prisma.device.findUnique({ where: { code } });
        if (existing) {
          await this.prisma.device.update({
            where: { code },
            data: { name, longitude, latitude, categoryId: categoryId || existing.categoryId, location: cols[locationIdx] || existing.location, type: cols[typeIdx] || existing.type },
          });
        } else {
          await this.prisma.device.create({
            data: {
              code, name, longitude, latitude, categoryId,
              location: cols[locationIdx] || '',
              type: cols[typeIdx] || '摄像头',
            },
          });
        }
        success++;
      } catch (e) {
        failed++;
        errors.push(`第${i + 1}行: ${e.message}`);
      }
    }

    return { success, failed, errors: errors.slice(0, 20) };
  }

  // CSV import template
  generateCsvTemplate(): string {
    const header = '设备编号,设备名称,区域,设备分类,经度,纬度,位置描述,设备类型,坐标来源';
    const example1 = 'CAM-001,东门摄像头,广安区,天网赋能项目,116.397428,39.90923,东城区东华门街道,摄像头,wgs84';
    const example2 = 'CAM-002,西门摄像头,经开区,天网维护,116.397500,39.909230,西城区西长安街,摄像头,gcj02';
    const example3 = 'CAM-003,北门摄像头,岳池县,天网新建2026,116.404,39.915,东城区北池子大街,摄像头,bd09';
    const note1 = '# 坐标来源: wgs84(GPS/手机), gcj02(高德/腾讯), bd09(百度), 留空默认wgs84';
    const note2 = '# 区域和设备分类: 请使用系统中已有的分类名称，留空则不关联分类';
    return [header, example1, example2, example3, note1, note2].join(String.fromCharCode(10));
  }

  // Coordinate format conversion: DMS -> decimal
  parseCoordinate(value: string): number | null {
    if (!value) return null;
    const str = value.trim();
    const num = parseFloat(str);
    if (!isNaN(num)) return num;
    // DMS: 116°23'50.74"
    const dmsMatch = str.match(/(\d+)[°]\s*(\d+)['′]\s*([\d.]+)/);
    if (dmsMatch) {
      const d = parseInt(dmsMatch[1]);
      const m = parseInt(dmsMatch[2]);
      const s = parseFloat(dmsMatch[3]);
      return d + m / 60 + s / 3600;
    }
    return null;
  }


  // ========== 新建设备导入 ==========
  generateNewBuildCsvTemplate(): string {
    const header = '设备编号,设备名称,区域,设备分类,经度,纬度,位置描述,负责人,坐标来源';
    const example1 = 'CAM-NB-001,东门新建摄像头,广安区,天网赋能项目,116.397428,39.90923,东城区东华门街道,tech01,wgs84';
    const example2 = 'CAM-NB-002,西门新建摄像头,经开区,天网维护,116.397500,39.909230,西城区西长安街,tech01,gcj02';
    const example3 = 'CAM-NB-003,北门新建摄像头,岳池县,天网新建2026,116.404,39.915,东城区北池子大街,,bd09';
    const note1 = '# 此模板用于导入待新建的设备，导入后自动创建建设工单(NEW_BUILD)';
    const note2 = '# 设备状态自动设为 OFFLINE(待建设)，建设完成后自动变为 ONLINE';
    const note3 = '# 坐标来源: wgs84(GPS/手机), gcj02(高德/腾讯), bd09(百度), 留空默认wgs84';
    const note4 = '# 区域和设备分类: 请使用系统中已有的分类名称，留空则不关联分类';
    const note5 = '# 负责人: 填写用户名(如tech01)，留空则不指派';
    return [header, example1, example2, example3, note1, note2, note3, note4, note5].join(String.fromCharCode(10));
  }

  async importNewBuildDevices(csvContent: string, userId: string) {
    const rows = this.parseCsvRows(csvContent);
    if (rows.length < 2) throw new Error('CSV 文件为空或只有表头');

    const header = rows[0].map(h => h.trim().toLowerCase());
    const codeIdx = header.findIndex(h => h.includes('编号') || h === 'code');
    const nameIdx = header.findIndex(h => h.includes('名称') || h === 'name');
    const lngIdx = header.findIndex(h => h.includes('经度') || h === 'longitude' || h === 'lng');
    const latIdx = header.findIndex(h => h.includes('纬度') || h === 'latitude' || h === 'lat');
    const locationIdx = header.findIndex(h => h.includes('位置') || h === 'location');
    const regionIdx = header.findIndex(h => h === '区域' || h.includes('地区') || h === 'region');
    const categoryIdx = header.findIndex(h => h === '设备分类' || h.includes('项目') || h === 'category');
    const assigneeIdx = header.findIndex(h => h.includes('负责人') || h === 'assignee');

    if (codeIdx === -1 || nameIdx === -1 || lngIdx === -1 || latIdx === -1) {
      throw new Error('CSV 必须包含: 设备编号/编码、设备名称、经度/longitude、纬度/latitude');
    }

    // 预加载分类
    const allCategories = await this.prisma.deviceCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true, parentId: true, level: true },
    });
    const regionMap: Record<string, { id: string; children: Record<string, string> }> = {};
    for (const cat of allCategories) {
      if (cat.level === 1) regionMap[cat.name] = { id: cat.id, children: {} };
    }
    for (const cat of allCategories) {
      if (cat.level === 2 && cat.parentId) {
        const parentRegion = Object.keys(regionMap).find(k => regionMap[k].id === cat.parentId);
        if (parentRegion) regionMap[parentRegion].children[cat.name] = cat.id;
      }
    }

    // 预加载用户
    const users = await this.prisma.user.findMany({ where: { isActive: true }, select: { id: true, username: true } });
    const userMap: Record<string, string> = {};
    users.forEach(u => { userMap[u.username] = u.id; });

    let success = 0, failed = 0;
    const errors: string[] = [];
    const ticketNos: string[] = [];

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      const code = (cols[codeIdx] || '').trim();
      const name = (cols[nameIdx] || '').trim();
      const rawLng = this.parseCoordinate((cols[lngIdx] || '').trim());
      const rawLat = this.parseCoordinate((cols[latIdx] || '').trim());

      if (!code || !name) { failed++; errors.push(`第${i + 1}行: 缺少编号或名称`); continue; }
      if (rawLng === null || rawLat === null) { failed++; errors.push(`第${i + 1}行: 经纬度无效`); continue; }

      // 坐标转换
      const coordSource = (cols[header.length - 1] || '').trim().toLowerCase();
      let longitude: number, latitude: number;
      if (coordSource === 'bd09' || coordSource === '百度') {
        [longitude, latitude] = bd09ToGcj02(rawLng, rawLat);
      } else if (coordSource === 'gcj02' || coordSource === '高德' || coordSource === '腾讯') {
        longitude = rawLng; latitude = rawLat;
      } else {
        [longitude, latitude] = wgs84ToGcj02(rawLng, rawLat);
      }

      // 匹配区域和分类
      let categoryId: string | null = null;
      const regionName = regionIdx >= 0 ? (cols[regionIdx] || '').trim() : '';
      const categoryName = categoryIdx >= 0 ? (cols[categoryIdx] || '').trim() : '';
      if (regionName && categoryName) {
        const region = regionMap[regionName];
        if (region && region.children[categoryName]) categoryId = region.children[categoryName];
      } else if (regionName) {
        const region = regionMap[regionName];
        if (region) { const first = Object.values(region.children)[0]; if (first) categoryId = first; }
      }

      // 负责人
      const assigneeName = assigneeIdx >= 0 ? (cols[assigneeIdx] || '').trim() : '';
      const assigneeId = assigneeName && userMap[assigneeName] ? userMap[assigneeName] : undefined;

      try {
        // 创建或更新设备（状态为 OFFLINE = 待建设）
        let device: any;
        const existing = await this.prisma.device.findUnique({ where: { code } });
        if (existing) {
          device = await this.prisma.device.update({
            where: { code },
            data: { name, longitude, latitude, categoryId: categoryId || existing.categoryId, location: cols[locationIdx] || existing.location, type: '新建', status: 'OFFLINE' },
          });
        } else {
          device = await this.prisma.device.create({
            data: { code, name, longitude, latitude, categoryId, location: cols[locationIdx] || '', type: '新建', status: 'OFFLINE' },
          });
        }

        // 生成工单号
        const ticketNo = 'TW' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();

        // 创建建设工单
        await this.prisma.ticket.create({
          data: {
            ticketNo,
            title: name + ' - 新建安装',
            description: '设备编号: ' + code + '\n位置: ' + (cols[locationIdx] || '待定') + '\n需要进行新建安装',
            type: 'NEW_BUILD' as any,
            priority: 'NORMAL' as any,
            status: assigneeId ? 'ASSIGNED' as any : 'PENDING' as any,
            deviceId: device.id,
            creatorId: userId,
            assigneeId,
            currentStep: 1,
            step1Status: 'pending',
          },
        });

        ticketNos.push(ticketNo);
        success++;
      } catch (e) {
        failed++;
        errors.push(`第${i + 1}行: ${e.message}`);
      }
    }

    this.logger.log(`新建设备导入: 成功 ${success}, 失败 ${failed}, 生成工单 ${ticketNos.length}`);
    return { success, failed, errors: errors.slice(0, 20), ticketNos };
  }


  // ========== 设备工单历史 ==========
  async getTicketHistory(deviceId: string) {
    const device = await this.prisma.device.findUnique({
      where: { id: deviceId },
      select: { id: true, name: true, code: true, location: true, type: true, status: true },
    });
    if (!device) throw new Error('设备不存在');

    const tickets = await this.prisma.ticket.findMany({
      where: { deviceId },
      include: {
        assignee: { select: { id: true, realName: true } },
        creator: { select: { id: true, realName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const closed = tickets.filter(t => t.closedAt && t.startedAt);
    const avgHours = closed.length > 0
      ? Math.round(closed.reduce((s, t) => s + (t.closedAt!.getTime() - t.startedAt!.getTime()) / 3600000, 0) / closed.length)
      : 0;

    return {
      device,
      stats: {
        totalTickets: tickets.length,
        openTickets: tickets.filter(t => !['CLOSED', 'COMPLETED'].includes(t.status)).length,
        avgRepairHours: avgHours,
        lastTicketAt: tickets[0]?.createdAt || null,
      },
      tickets: tickets.map(t => ({
        id: t.id, ticketNo: t.ticketNo, title: t.title, type: t.type,
        status: t.status, priority: t.priority, createdAt: t.createdAt,
        closedAt: t.closedAt, solution: t.solution,
        assignee: t.assignee, creator: t.creator,
      })),
    };
  }

  // ========== 服务端聚合+裁剪（小程序地图专用） ==========
  async getServerMarkers(opts: {
    swLat: number; swLng: number; neLat: number; neLng: number;
    zoom: number; status?: string; categoryId?: string; step?: number;
    bracketEmpty?: boolean;
  }) {
    const { swLat, swLng, neLat, neLng, zoom, status, categoryId, step, bracketEmpty } = opts;

    // 1. 查出视口内所有设备（带缓冲区）
    const latPad = (neLat - swLat) * 0.15;
    const lngPad = (neLng - swLng) * 0.15;
    const where: any = {
      latitude: { gte: swLat - latPad, lte: neLat + latPad },
      longitude: { gte: swLng - lngPad, lte: neLng + lngPad },
    };
    if (status) {
      if (status === 'OFFLINE') {
        where.status = { in: ['OFFLINE', 'MAINTENANCE'] };
      } else {
        where.status = status;
      }
    }
    if (categoryId) {
      const cat = await this.prisma.deviceCategory.findUnique({ where: { id: categoryId }, select: { level: true } });
      if (cat && cat.level === 1) {
        const children = await this.prisma.deviceCategory.findMany({ where: { parentId: categoryId }, select: { id: true } });
        where.categoryId = { in: [categoryId, ...children.map(c => c.id)] };
      } else {
        where.categoryId = categoryId;
      }
    }

    // 建设步骤筛选：只显示有对应步骤工单的设备
    if (step && step >= 1 && step <= 4) {
      where.tickets = {
        some: {
          type: 'NEW_BUILD',
          status: { notIn: ['CLOSED', 'COMPLETED'] },
          currentStep: step,
        },
      };
    }

    // 支臂1为空筛选：显示建设工单中支臂1长度为0或为空的设备
    if (bracketEmpty) {
      where.tickets = {
        some: {
          type: 'NEW_BUILD',
          status: { notIn: ['CLOSED', 'COMPLETED'] },
          OR: [
            { step1BracketLength1: null },
            { step1BracketLength1: 0 },
          ],
        },
      };
    }

    const devices = await this.prisma.device.findMany({
      where,
      select: {
        id: true, code: true, name: true, status: true,
        latitude: true, longitude: true, location: true,
        tickets: {
          where: { type: 'NEW_BUILD', status: { notIn: ['CLOSED', 'COMPLETED'] } },
          select: { currentStep: true },
          take: 1,
        },
      },
    });

    // 2. 扁平化 + 添加 currentStep
    const items = devices.map((d: any) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      status: d.status,
      latitude: Number(d.latitude),
      longitude: Number(d.longitude),
      location: d.location,
      currentStep: d.tickets?.[0]?.currentStep || null,
    }));

    // 3. 聚合逻辑
    // zoom >= 14: 不聚合，直接返回
    // zoom 12-13: 轻度聚合（~1km 网格）
    // zoom 10-11: 中度聚合（~3km 网格）
    // zoom < 10: 重度聚合（~5km 网格）
    let gridSize: number;
    if (zoom >= 14) gridSize = 0;
    else if (zoom >= 12) gridSize = 0.008;
    else if (zoom >= 10) gridSize = 0.02;
    else gridSize = 0.05;

    if (gridSize === 0 || items.length <= 80) {
      // 不聚合
      return { markers: items, total: items.length, clustered: false };
    }

    // 网格聚合
    const buckets = new Map<string, typeof items>();
    for (const item of items) {
      const key = Math.floor(item.latitude / gridSize) + '_' + Math.floor(item.longitude / gridSize);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(item);
    }

    const markers: any[] = [];
    for (const [, bucket] of buckets) {
      if (bucket.length === 1) {
        markers.push(bucket[0]);
      } else {
        // 聚合点
        const avgLat = bucket.reduce((s, d) => s + d.latitude, 0) / bucket.length;
        const avgLng = bucket.reduce((s, d) => s + d.longitude, 0) / bucket.length;
        const faultCount = bucket.filter(d => d.status === 'FAULT').length;
        const offlineCount = bucket.filter(d => d.status === 'OFFLINE').length;
        const maintCount = bucket.filter(d => d.status === 'MAINTENANCE').length;
        let domStatus = 'ONLINE';
        if (faultCount > 0) domStatus = 'FAULT';
        else if (offlineCount > 0) domStatus = 'OFFLINE';
        else if (maintCount > 0) domStatus = 'MAINTENANCE';

        markers.push({
          id: 'cluster_' + Math.round(avgLat * 10000) + '_' + Math.round(avgLng * 10000),
          isCluster: true,
          count: bucket.length,
          latitude: avgLat,
          longitude: avgLng,
          status: domStatus,
          // 返回聚合点内的设备ID列表（点击展开用）
          deviceIds: bucket.map(d => d.id),
        });
      }
    }

    // 4. 硬限制 200 个（按优先级：故障 > 离线 > 在线）
    markers.sort((a, b) => {
      const pri: Record<string, number> = { FAULT: 0, OFFLINE: 1, MAINTENANCE: 2, ONLINE: 3 };
      const pa = pri[a.status] ?? 9;
      const pb = pri[b.status] ?? 9;
      if (pa !== pb) return pa - pb;
      // 同优先级内：有建设步骤的排在后面（渲染在上层）
      const stepA = a.currentStep || 0;
      const stepB = b.currentStep || 0;
      return stepA - stepB;
    });
    const limited = markers.slice(0, 200);

    return { markers: limited, total: items.length, displayed: limited.length, clustered: true };
  }

  async allMarkers(opts: { status?: string; categoryId?: string; step?: number; bracketEmpty?: boolean }) {
    const where: any = {};
    if (opts.status) {
      where.status = opts.status;
    }
    if (opts.categoryId) {
      const children = await this.prisma.deviceCategory.findMany({
        where: { parentId: opts.categoryId },
        select: { id: true },
      });
      if (children.length > 0) {
        where.categoryId = { in: [opts.categoryId, ...children.map(c => c.id)] };
      } else {
        where.categoryId = opts.categoryId;
      }
    }
    const devices = await this.prisma.device.findMany({
      where,
      select: {
        id: true, name: true, code: true, status: true, type: true,
        latitude: true, longitude: true, location: true,
        ipAddress: true, manufacturer: true, model: true,
        tickets: {
          where: { type: 'NEW_BUILD', status: { notIn: ['CLOSED', 'COMPLETED'] } },
          select: { currentStep: true },
          take: 1,
        },
      },
    });

    let items = devices.map((d: any) => {
      const step = d.tickets?.[0]?.currentStep || null;
      delete d.tickets;
      return { ...d, latitude: Number(d.latitude), longitude: Number(d.longitude), currentStep: step };
    }).filter(d => d.latitude && d.longitude);

    // Client-side filters
    if (opts.step) {
      items = items.filter(d => d.currentStep === opts.step && (d.status === 'OFFLINE' || d.status === 'MAINTENANCE'));
    }
    if (opts.bracketEmpty) {
      // bracketEmpty needs ticket data - skip for now, filter client-side
    }

    return { devices: items, total: items.length };
  }



  async stepCounts() {
    // 统计当前在各建设步骤的设备数（通过在途建设工单的 currentStep）
    const rows: any[] = await this.prisma.$queryRawUnsafe(`
      SELECT t."currentStep" as step, COUNT(DISTINCT t.device_id) as count
      FROM tickets t
      WHERE t.type = 'NEW_BUILD'
        AND t.status NOT IN ('CLOSED', 'COMPLETED')
        AND t."currentStep" >= 1 AND t."currentStep" <= 4
        AND t.device_id IS NOT NULL
      GROUP BY t."currentStep"
    `);
    const result = { step1: 0, step2: 0, step3: 0, step4: 0 };
    for (const r of rows) {
      const s = Number(r.step);
      if (s >= 1 && s <= 4) result['step' + s] = Number(r.count);
    }
    return result;
  }

}