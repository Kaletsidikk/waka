import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ClassStatus } from '@eotc/database';
import { RoleName } from '@eotc/shared-types';
import { createClassSchema, updateClassStatusSchema } from '@eotc/validation';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { ClassesService } from './classes.service';

@Controller('classes')
@UseGuards(AuthGuard, RolesGuard)
@Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN, RoleName.TEACHER)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  list(@CurrentUser() actor: RequestUser) {
    return this.classesService.listClasses(actor);
  }

  @Post()
  create(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    return this.classesService.scheduleClass({
      actor,
      subjectId: parsed.data.subjectId,
      teacherId: parsed.data.teacherId,
      classType: parsed.data.classType,
      scheduledAt: parsed.data.scheduledAt,
      durationMinutes: parsed.data.durationMinutes,
      studentIds: parsed.data.studentIds,
      ipAddress: req.ip,
    });
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') classId: string,
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = updateClassStatusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    return this.classesService.updateStatus({
      actor,
      classId,
      status: parsed.data.status as ClassStatus,
      ipAddress: req.ip,
    });
  }
}
