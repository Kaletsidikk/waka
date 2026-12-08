import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { RoleName } from '@eotc/shared-types';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { TuitionService } from './tuition.service';

@Controller('tuition')
@UseGuards(AuthGuard, RolesGuard)
export class TuitionController {
  constructor(private readonly tuitionService: TuitionService) {}

  @Post()
  @Roles(RoleName.STUDENT)
  submitReceipt(
    @CurrentUser() user: RequestUser,
    @Body()
    body: {
      billingMonth?: string;
      amountLabel?: string;
      receiptData?: string;
      note?: string;
    },
  ) {
    return this.tuitionService.submitReceipt(user.id, body);
  }

  @Get('my')
  @Roles(RoleName.STUDENT)
  listMy(@CurrentUser() user: RequestUser) {
    return this.tuitionService.listForStudent(user.id);
  }

  @Get()
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  listAll() {
    return this.tuitionService.listAll();
  }

  @Patch(':id/status')
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.tuitionService.updateStatus(id, status);
  }
}
