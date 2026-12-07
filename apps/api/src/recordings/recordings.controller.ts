import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import * as fs from 'fs';
import { RoleName } from '@eotc/shared-types';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { RecordingsService } from './recordings.service';

@Controller('recordings')
export class RecordingsController {
  constructor(private readonly recordingsService: RecordingsService) {}

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  list(@CurrentUser() actor: RequestUser) {
    return this.recordingsService.listRecordings(actor);
  }

  @Get(':id/playback-url')
  @UseGuards(AuthGuard, RolesGuard)
  getPlaybackUrl(
    @Param('id') recordingId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    const baseApiUrl = `${req.protocol}://${req.get('host')}/api`;
    return this.recordingsService.getSignedPlaybackUrl(recordingId, actor, baseApiUrl, req.ip);
  }

  @Get(':id/stream')
  async streamLocal(
    @Param('id') recordingId: string,
    @Query('token') token: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    if (!token || !this.recordingsService.verifyLocalToken(recordingId, token)) {
      throw new ForbiddenException('Invalid or expired playback token');
    }

    const sessionId = await this.recordingsService.findRecordingSessionId(recordingId);
    const filePath = this.recordingsService.getLocalRecordingPath(sessionId);
    if (!fs.existsSync(filePath)) {
      return res.status(404).send('Recording file not found');
    }

    const stat = fs.statSync(filePath);
    const range = req.headers.range;

    if (range) {
      const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
      const start = parseInt(startStr, 10);
      const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': 'video/webm',
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': 'video/webm',
    });
    fs.createReadStream(filePath).pipe(res);
  }

  @Post(':sessionId/start')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.TEACHER, RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @HttpCode(HttpStatus.OK)
  start(
    @Param('sessionId') sessionId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.recordingsService.startRecording(sessionId, actor, req.ip);
  }

  @Post(':sessionId/upload')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.TEACHER, RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 250 * 1024 * 1024 },
    }),
  )
  @HttpCode(HttpStatus.OK)
  upload(
    @Param('sessionId') sessionId: string,
    @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined,
    @Body('durationSeconds') durationRaw: string | undefined,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Recording file is required');
    }

    const durationSeconds = durationRaw ? Math.max(0, Math.round(Number(durationRaw))) : undefined;

    return this.recordingsService.uploadAndFinalize({
      sessionId,
      actor,
      fileBuffer: file.buffer,
      mimeType: file.mimetype || 'video/webm',
      durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : undefined,
      ipAddress: req.ip,
    });
  }

  @Post(':sessionId/fail')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.TEACHER, RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @HttpCode(HttpStatus.OK)
  fail(
    @Param('sessionId') sessionId: string,
    @Body('reason') reason: string | undefined,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.recordingsService.markFailed(
      sessionId,
      actor,
      reason || 'Browser recording failed',
      req.ip,
    );
  }

  @Delete(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  remove(
    @Param('id') recordingId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.recordingsService.deleteRecording(recordingId, actor, req.ip);
  }
}
