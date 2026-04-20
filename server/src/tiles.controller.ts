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
    const cleanY = y.replace('.png', '').replace('.jpg', '');
    // 使用高德地图瓦片（通过 webrender 子域名）
    const servers = ['webrd01', 'webrd02', 'webrd03', 'webrd04'];
    const server = servers[Math.floor(Math.random() * servers.length)];
    const tileUrl = `https://${server}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=${x}&y=${cleanY}&z=${z}`;

    return new Promise((resolve) => {
      const req = https.get(tileUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://www.amap.com/',
        },
        timeout: 8000,
      }, (tileRes) => {
        const chunks: Buffer[] = [];
        tileRes.on('data', (chunk: Buffer) => chunks.push(chunk));
        tileRes.on('end', () => {
          const buf = Buffer.concat(chunks);
          res.setHeader('Content-Type', 'image/png');
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.send(buf);
        });
      });

      req.on('error', (e) => {
        console.error('Tile proxy error:', e.message);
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
