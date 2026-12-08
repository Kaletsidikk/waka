import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TuitionController } from './tuition.controller';
import { TuitionService } from './tuition.service';

@Module({
  imports: [AuthModule],
  controllers: [TuitionController],
  providers: [TuitionService],
})
export class TuitionModule {}
