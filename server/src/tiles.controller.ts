import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Response } from 'express';
import * as https from 'https';
import * as http from 'http';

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
    // 使用腾讯地图瓦片（国内可用，高德已封锁）
    const servers = ['rt0', 'rt1', 'rt2', 'rt3'];
    const server = servers[Math.floor(Math.random() * servers.length)];
    const tileUrl = `https://${server}.map.gtimg.com/tile?z=${z}&x=${x}&y=${cleanY}&styleid=1&version=297`;

    return new Promise((resolve) => {
      const proto = tileUrl.startsWith('https') ? https : http;
      const req = proto.get(tileUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://map.qq.com/',
        },
        timeout: 8000,
      }, (tileRes) => {
        // 腾讯返回 JPEG，设正确的 content-type
        const contentType = 'image/jpeg';
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('Access-Control-Allow-Origin', '*');
        tileRes.pipe(res);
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
