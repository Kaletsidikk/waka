import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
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
import { MaterialsService } from './materials.service';

@Controller('materials')
export class MaterialsController {
  constructor(private readonly materialsService: MaterialsService) {}

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  list(@CurrentUser() actor: RequestUser) {
    return this.materialsService.listMaterials(actor);
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 250 * 1024 * 1024 },
    }),
  )
  upload(
    @UploadedFile()
    file: { buffer: Buffer; mimetype: string; originalname: string } | undefined,
    @Body('subjectId') subjectId: string | undefined,
    @Body('title') title: string | undefined,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Material file is required');
    }
    if (!subjectId || !title?.trim()) {
      throw new BadRequestException('subjectId and title are required');
    }

    return this.materialsService.uploadMaterial({
      actor,
      subjectId,
      title,
      originalName: file.originalname,
      mimeType: file.mimetype,
      buffer: file.buffer,
      ipAddress: req.ip,
    });
  }

  @Get(':id/download-url')
  @UseGuards(AuthGuard, RolesGuard)
  getDownloadUrl(
    @Param('id') materialId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    const baseApiUrl = `${req.protocol}://${req.get('host')}/api`;
    return this.materialsService.getSignedDownloadUrl(materialId, actor, baseApiUrl);
  }

  @Get(':id/stream')
  async streamLocal(
    @Param('id') materialId: string,
    @Query('token') token: string | undefined,
    @Res() res: Response,
  ) {
    if (!token || !this.materialsService.verifyLocalToken(materialId, token)) {
      throw new ForbiddenException('Invalid or expired download token');
    }

    const { filePath, mimeType, title } = await this.materialsService.getLocalMaterialFile(
      materialId,
    );
    if (!fs.existsSync(filePath)) {
      return res.status(404).send('Material file not found');
    }

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(title)}"`);
    fs.createReadStream(filePath).pipe(res);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  remove(
    @Param('id') materialId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.materialsService.deleteMaterial(materialId, actor, req.ip);
  }
}
