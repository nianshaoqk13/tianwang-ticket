import { Injectable, Logger } from '@nestjs/common';
import * as https from 'https';

@Injectable()
export class NotifyService {
  private readonly logger = new Logger(NotifyService.name);
  private webhookUrl = process.env.WECOM_WEBHOOK_URL || '';

  setWebhookUrl(url: string) {
    this.webhookUrl = url;
  }

  /**
   * 发送企业微信群消息（Markdown 格式）
   */
  async sendMarkdown(content: string): Promise<boolean> {
    if (!this.webhookUrl) {
      this.logger.warn('WECOM_WEBHOOK_URL 未配置，跳过通知');
      return false;
    }
    const body = JSON.stringify({
      msgtype: 'markdown',
      markdown: { content },
    });
    return this._post(body);
  }

  /**
   * 发送文本消息
   */
  async sendText(content: string, mentionedList?: string[]): Promise<boolean> {
    if (!this.webhookUrl) return false;
    const body = JSON.stringify({
      msgtype: 'text',
      text: { content, mentioned_list: mentionedList },
    });
    return this._post(body);
  }

  /**
   * 工单创建通知
   */
  async notifyTicketCreated(ticket: any) {
    const typeText: Record<string, string> = {
      FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
      INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
    };
    const priorityText: Record<string, string> = {
      URGENT: '🔴 紧急', HIGH: '🟠 高', NORMAL: '🟢 普通', LOW: '⚪ 低',
    };
    const md = [
      '## 📋 新工单创建',
      `> **工单号**: ${ticket.ticketNo}`,
      `> **标题**: ${ticket.title}`,
      `> **类型**: ${typeText[ticket.type] || ticket.type}`,
      `> **优先级**: ${priorityText[ticket.priority] || ticket.priority}`,
      `> **创建人**: ${ticket.creator?.realName || '未知'}`,
      ticket.device ? `> **设备**: ${ticket.device.name}（${ticket.device.code}）` : '',
      ticket.device?.location ? `> **位置**: ${ticket.device.location}` : '',
      `> **时间**: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`,
    ].filter(Boolean).join('\n');
    await this.sendMarkdown(md);
  }

  /**
   * 工单关闭/完成通知
   */
  async notifyTicketClosed(ticket: any, closedBy?: string) {
    const md = [
      '## ✅ 工单已关闭',
      `> **工单号**: ${ticket.ticketNo}`,
      `> **标题**: ${ticket.title}`,
      `> **处理人**: ${ticket.assignee?.realName || '未指派'}`,
      closedBy ? `> **关闭人**: ${closedBy}` : '',
      ticket.solution ? `> **解决方案**: ${ticket.solution}` : '',
      ticket.resultRemark ? `> **备注**: ${ticket.resultRemark}` : '',
      ticket.device ? `> **设备**: ${ticket.device.name}（${ticket.device.code}）` : '',
      `> **时间**: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`,
    ].filter(Boolean).join('\n');
    await this.sendMarkdown(md);
  }

  private _post(body: string): Promise<boolean> {
    return new Promise((resolve) => {
      const url = new URL(this.webhookUrl);
      const req = https.request({
        hostname: url.hostname,
        port: 443,
        path: url.pathname + url.search,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
        timeout: 10000,
      }, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            if (json.errcode === 0) {
              this.logger.log('企业微信通知发送成功');
              resolve(true);
            } else {
              this.logger.error('企业微信通知失败:', json);
              resolve(false);
            }
          } catch (e) {
            this.logger.error('企业微信通知解析失败:', e);
            resolve(false);
          }
        });
      });
      req.on('error', (e) => { this.logger.error('企业微信通知请求失败:', e.message); resolve(false); });
      req.on('timeout', () => { req.destroy(); resolve(false); });
      req.write(body);
      req.end();
    });
  }
}
