import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { RoleName } from '@eotc/shared-types';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ApplicationsService } from './applications.service';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Get('subjects')
  listSubjects() {
    return this.applicationsService.listSubjects();
  }

  @Post()
  create(
    @Body()
    body: {
      fullName?: string;
      telegramPhone?: string;
      email?: string;
      gender?: string;
      address?: string;
      previousEducation?: string;
      desiredSubject?: string;
      learningMethod?: string;
      paymentAbility?: string;
      scholarshipReason?: string;
      receiptData?: string;
    },
  ) {
    return this.applicationsService.create(body);
  }

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  listAll() {
    return this.applicationsService.listAll();
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.applicationsService.updateStatus(id, status);
  }
}
