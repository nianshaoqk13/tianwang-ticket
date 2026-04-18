import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Response } from 'express';
import * as https from 'https';

@Controller('tiles')
@ApiExcludeController()
export class TilesController {
  @Get(':z/:x/:y')
  async getTile(
    @Param('z') z: string,
    @Param('x') x: string,
    @Param('y') y: string,
    @Res() res: Response,
  ) {
    const cleanY = y.replace('.png', '');
    // 尝试多个高德瓦片服务器
    const hosts = ['webst01', 'webst02', 'webst03', 'webst04'];
    const host = hosts[Math.floor(Math.random() * hosts.length)];
    const tileUrl = `https://${host}.is.autonavi.com/appmaptile?style=7&x=${x}&y=${cleanY}&z=${z}`;

    return new Promise((resolve) => {
      const req = https.get(tileUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://www.amap.com/',
        },
        timeout: 5000,
      }, (tileRes) => {
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        tileRes.pipe(res);
      });

      req.on('error', () => {
        res.status(404).send('Tile not found');
        resolve(null);
      });

      req.on('timeout', () => {
        req.destroy();
        res.status(404).send('Tile timeout');
        resolve(null);
      });
    });
  }
}
