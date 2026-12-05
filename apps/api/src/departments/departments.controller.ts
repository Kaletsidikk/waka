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
import {
  assignTeacherDepartmentSchema,
  createDepartmentSchema,
  createSubjectSchema,
} from '@eotc/validation';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { DepartmentsService } from './departments.service';

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get('departments')
  listDepartments() {
    return this.departmentsService.listDepartments();
  }

  @Post('departments')
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  createDepartment(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = createDepartmentSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    return this.departmentsService.createDepartment({
      actorId: actor.id,
      name: parsed.data.name,
      description: parsed.data.description,
      ipAddress: req.ip,
    });
  }

  @Post('subjects')
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  createSubject(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = createSubjectSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    return this.departmentsService.createSubject({
      actorId: actor.id,
      departmentId: parsed.data.departmentId,
      name: parsed.data.name,
      description: parsed.data.description,
      ipAddress: req.ip,
    });
  }

  @Post('departments/assign-teacher')
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  assignTeacher(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = assignTeacherDepartmentSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    return this.departmentsService.assignTeacher({
      actorId: actor.id,
      teacherId: parsed.data.teacherId,
      departmentId: parsed.data.departmentId,
      ipAddress: req.ip,
    });
  }

  @Delete('departments/assign-teacher/:teacherId/:departmentId')
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  removeTeacher(
    @Param('teacherId') teacherId: string,
    @Param('departmentId') departmentId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.departmentsService.removeTeacherAssignment(teacherId, departmentId, actor.id);
  }
}
