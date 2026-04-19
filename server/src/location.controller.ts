import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import * as https from 'https';

@ApiTags('位置服务')
@Controller('location')
export class LocationController {
  private tencentKey = process.env.TENCENT_MAP_KEY || '';

  @Get('reverse-geocode')
  @ApiOperation({ summary: '反向地理编码（经纬度→地名）' })
  async reverseGeocode(
    @Query('longitude') longitude: string,
    @Query('latitude') latitude: string,
  ) {
    if (!longitude || !latitude) {
      return { code: -1, message: '缺少经纬度参数' };
    }

    try {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);

      // 优先用腾讯地图（国内精准，有 Key）
      if (this.tencentKey) {
        const addr = await this._queryTencent(lat, lng);
        if (addr) return { code: 0, data: { address: addr } };
      }

      // 降级用 Photon（免 Key）
      const addr = await this._queryPhoton(lat, lng);
      return { code: 0, data: { address: addr || '' } };
    } catch (e) {
      return { code: 0, data: { address: '' } };
    }
  }

  private _queryTencent(lat: number, lng: number): Promise<string> {
    return new Promise((resolve) => {
      const url = `https://apis.map.qq.com/ws/geocoder/v1/?location=${lat},${lng}&key=${this.tencentKey}&get_poi=0`;
      const req = https.get(url, { timeout: 3000 }, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            if (json.status === 0 && json.result) {
              resolve(json.result.address || '');
            } else {
              resolve('');
            }
          } catch (e) { resolve(''); }
        });
      });
      req.on('error', () => resolve(''));
      req.on('timeout', () => { req.destroy(); resolve(''); });
    });
  }

  private _queryPhoton(lat: number, lng: number): Promise<string> {
    return new Promise((resolve) => {
      const url = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`;
      const req = https.get(url, {
        headers: { 'User-Agent': 'TianWangTicket/1.0' },
        timeout: 5000,
      }, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            if (json.features && json.features.length > 0) {
              const p = json.features[0].properties;
              const parts = [];
              if (p.city) parts.push(p.city);
              if (p.district) parts.push(p.district);
              if (p.locality) parts.push(p.locality);
              else if (p.name) parts.push(p.name);
              resolve(parts.join('') || '');
            } else { resolve(''); }
          } catch (e) { resolve(''); }
        });
      });
      req.on('error', () => resolve(''));
      req.on('timeout', () => { req.destroy(); resolve(''); });
    });
  }
}
