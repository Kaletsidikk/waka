import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { RoleName } from '@eotc/shared-types';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { ClassroomsService } from './classrooms.service';

@Controller('classrooms')
@UseGuards(AuthGuard, RolesGuard)
export class ClassroomsController {
  constructor(private readonly classroomsService: ClassroomsService) {}

  @Post('start/:classId')
  @Roles(RoleName.TEACHER, RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @HttpCode(HttpStatus.OK)
  start(
    @Param('classId') classId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.classroomsService.startClassroom(classId, actor, req.ip);
  }

  @Post('join/:classId')
  @HttpCode(HttpStatus.OK)
  join(
    @Param('classId') classId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.classroomsService.joinClassroom(classId, actor, req.ip);
  }

  @Post('monitor/:classId')
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @HttpCode(HttpStatus.OK)
  monitor(
    @Param('classId') classId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.classroomsService.monitorClassroom(classId, actor, req.ip);
  }

  @Post('leave/:sessionId')
  @HttpCode(HttpStatus.OK)
  leave(
    @Param('sessionId') sessionId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.classroomsService.leaveClassroom(sessionId, actor);
  }

  @Post('end/:classId')
  @Roles(RoleName.TEACHER, RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @HttpCode(HttpStatus.OK)
  end(
    @Param('classId') classId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.classroomsService.endClassroom(classId, actor, req.ip);
  }
}
