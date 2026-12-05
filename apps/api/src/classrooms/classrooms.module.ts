import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ClassroomsController } from './classrooms.controller';
import { ClassroomsService } from './classrooms.service';
import { ClassroomsGateway } from './classrooms.gateway';

@Module({
  imports: [AuthModule],
  controllers: [ClassroomsController],
  providers: [ClassroomsService, ClassroomsGateway],
  exports: [ClassroomsService, ClassroomsGateway],
})
export class ClassroomsModule {}
