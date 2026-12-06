import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { RoleName, UserStatus } from '@eotc/shared-types';
import {
  createUserSchema,
  updateUserRolesSchema,
  updateUserSchema,
  updateUserStatusSchema,
} from '@eotc/validation';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
@Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list(
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.usersService.listUsers({ role, status, search });
  }

  @Post()
  create(
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.usersService.createUser({
      actor,
      email: parsed.data.email,
      password: parsed.data.password,
      fullName: parsed.data.fullName,
      roles: parsed.data.roles as RoleName[],
      ipAddress: req.ip,
    });
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') targetUserId: string,
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = updateUserStatusSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.usersService.updateStatus({
      actor,
      targetUserId,
      status: parsed.data.status as UserStatus,
      ipAddress: req.ip,
    });
  }

  @Patch(':id/roles')
  updateRoles(
    @Param('id') targetUserId: string,
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = updateUserRolesSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.usersService.updateRoles({
      actor,
      targetUserId,
      roles: parsed.data.roles as RoleName[],
      ipAddress: req.ip,
    });
  }

  @Patch(':id')
  updateUser(
    @Param('id') targetUserId: string,
    @CurrentUser() actor: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.usersService.updateUser({
      actor,
      targetUserId,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      roles: parsed.data.roles as RoleName[],
      ipAddress: req.ip,
    });
  }
}
