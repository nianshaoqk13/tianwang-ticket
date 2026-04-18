import { Controller, Post, UseGuards, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { diskStorage } from 'multer';
import { v4 as uuid } from 'uuid';
import * as path from 'path';
import * as sharp from 'sharp';

@ApiTags('文件上传')
@Controller('upload')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UploadController {
  @Post()
  @ApiOperation({ summary: '上传文件' })
  @UseInterceptors(FilesInterceptor('files', 9, {
    storage: diskStorage({
      destination: path.join(__dirname, '..', 'uploads'),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || '.jpg';
        cb(null, `${uuid()}${ext}`);
      },
    }),
    limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') },
  }))
  async upload(@UploadedFiles() files: Express.Multer.File[]) {
    const urls = [];
    for (const file of (files || [])) {
      const filePath = path.join(__dirname, '..', 'uploads', file.filename);
      try {
        // Add watermark
        const now = new Date();
        const timeStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
        
        const image = sharp(filePath);
        const metadata = await image.metadata();
        const w = metadata.width || 1080;
        const fontSize = Math.max(Math.round(w * 0.035), 24);
        
        // Create watermark SVG overlay
        const lines = ['天网维护工单系统', timeStr];
        const barHeight = fontSize * lines.length * 1.8 + 20;
        const svgLines = lines.map((line, i) => 
          `<text x="20" y="${fontSize + 15 + i * fontSize * 1.6}" fill="white" font-size="${fontSize}" font-family="sans-serif">${line}</text>`
        ).join('');
        
        const svgWatermark = Buffer.from(
          `<svg width="${w}" height="${barHeight}">
            <rect width="100%" height="100%" fill="rgba(0,0,0,0.45)"/>
            ${svgLines}
          </svg>`
        );
        
        const finalHeight = (metadata.height || 1440);
        await image
          .composite([{
            input: svgWatermark,
            top: finalHeight - barHeight,
            left: 0,
          }])
          .jpeg({ quality: 85 })
          .toFile(filePath.replace(/\.[^.]+$/, '_wm.jpg'));
        
        // Use watermarked file
        const wmFilename = file.filename.replace(/\.[^.]+$/, '_wm.jpg');
        urls.push(`/uploads/${wmFilename}`);
      } catch (e) {
        // If watermark fails, use original
        console.error('Watermark error:', e.message);
        urls.push(`/uploads/${file.filename}`);
      }
    }
    return { code: 0, data: urls };
  }
}
