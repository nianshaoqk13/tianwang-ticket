import { Controller, Post, UseGuards, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { diskStorage } from 'multer';
import { v4 as uuid } from 'uuid';
import * as path from 'path';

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
      urls.push(`/uploads/${file.filename}`);
    }
    return { code: 0, data: urls };
  }
}
