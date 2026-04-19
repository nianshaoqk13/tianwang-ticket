import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import * as https from 'https';

@ApiTags('位置服务')
@Controller('location')
export class LocationController {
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
      const address = await this._queryPhoton(parseFloat(latitude), parseFloat(longitude));
      return { code: 0, data: { address: address || '' } };
    } catch (e) {
      return { code: 0, data: { address: '' } };
    }
  }

  // 使用 Photon API（OpenStreetMap，免Key，国内可达）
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
              // 拼接地址：城市 + 区 + 街道/地名
              const parts = [];
              if (p.city) parts.push(p.city);
              if (p.district) parts.push(p.district);
              if (p.locality) parts.push(p.locality);
              else if (p.name) parts.push(p.name);
              const addr = parts.join('');
              resolve(addr || '');
            } else {
              resolve('');
            }
          } catch (e) {
            resolve('');
          }
        });
      });
      req.on('error', () => resolve(''));
      req.on('timeout', () => { req.destroy(); resolve(''); });
    });
  }
}
