import { BadRequestException, Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { RoleName } from '@eotc/shared-types';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { PortalsService } from './portals.service';

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class PortalsController {
  constructor(private readonly portalsService: PortalsService) {}

  @Get('teacher/dashboard')
  @Roles(RoleName.TEACHER)
  getTeacherDashboard(@CurrentUser() user: RequestUser) {
    return this.portalsService.getTeacherDashboard(user.id);
  }

  @Get('student/dashboard')
  @Roles(RoleName.STUDENT)
  getStudentDashboard(@CurrentUser() user: RequestUser) {
    return this.portalsService.getStudentDashboard(user.id);
  }

  @Get('student/catalog')
  @Roles(RoleName.STUDENT)
  getStudentCatalog(@CurrentUser() user: RequestUser) {
    return this.portalsService.getStudentCatalog(user.id);
  }

  @Post('student/enroll')
  @Roles(RoleName.STUDENT)
  async enrollSelf(
    @CurrentUser() user: RequestUser,
    @Body() body: { subjectId?: string; teacherId?: string },
  ) {
    if (!body?.subjectId || !body?.teacherId) {
      throw new BadRequestException('subjectId and teacherId are required');
    }
    try {
      return await this.portalsService.enrollSelf({
        studentId: user.id,
        subjectId: body.subjectId,
        teacherId: body.teacherId,
      });
    } catch (err) {
      throw new BadRequestException(err instanceof Error ? err.message : 'Enrollment failed');
    }
  }
}
