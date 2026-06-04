import { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  Get,
  Post,
  Res,
  Controller,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { BackupService } from './backup.service';
import { AuthUser } from '../../shared/types';
import { ForbiddenException, BadRequestException } from '../../core/errors/app.exception';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

/** Multer (memory storage) gives us the file buffer directly. */
type UploadedBackup = { buffer?: Buffer; originalname?: string };

@ApiTags('Backup')
@ApiBearerAuth()
@Controller('api/backup')
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  /** Owner-only. Backup/restore can read and overwrite the entire database. */
  private assertOwner(actor: AuthUser) {
    if (!actor?.isSuperAdmin) {
      throw new ForbiddenException('Only the Owner can manage backups.');
    }
  }

  @Get()
  @ApiOperation({ summary: 'Download a full database backup (Owner only)' })
  async download(@CurrentUser() actor: AuthUser, @Res() res: Response) {
    this.assertOwner(actor);
    const data = await this.backupService.createBackup();
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="quran-backup-${stamp}.json"`);
    res.send(data);
  }

  @Post('restore')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Restore the database from an uploaded backup (Owner only)' })
  async restore(@CurrentUser() actor: AuthUser, @UploadedFile() file: UploadedBackup) {
    this.assertOwner(actor);
    if (!file?.buffer) throw new BadRequestException('No backup file was uploaded.');
    return this.backupService.restoreBackup(file.buffer.toString('utf8'));
  }
}
