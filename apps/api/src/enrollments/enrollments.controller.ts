import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { RoleName } from '@eotc/shared-types';
import { enrollStudentSchema } from '@eotc/validation';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { EnrollmentsService } from './enrollments.service';

@Controller('enrollments')
@UseGuards(AuthGuard, RolesGuard)
@Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get()
  list() {
    return this.enrollmentsService.listEnrollments();
  }

  @Post()
  enroll(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = enrollStudentSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    return this.enrollmentsService.enrollStudent({
      actorId: actor.id,
      studentId: parsed.data.studentId,
      subjectId: parsed.data.subjectId,
      teacherId: parsed.data.teacherId,
      ipAddress: req.ip,
    });
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.enrollmentsService.removeEnrollment(id, actor.id);
  }
}
