import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PortalsController } from './portals.controller';
import { PortalsService } from './portals.service';

@Module({
  imports: [AuthModule],
  controllers: [PortalsController],
  providers: [PortalsService],
})
export class PortalsModule {}
