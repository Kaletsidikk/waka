import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PortalsModule } from './portals/portals.module';
import { DepartmentsModule } from './departments/departments.module';
import { EnrollmentsModule } from './enrollments/enrollments.module';
import { ClassesModule } from './classes/classes.module';
import { ClassroomsModule } from './classrooms/classrooms.module';
import { RecordingsModule } from './recordings/recordings.module';
import { MaterialsModule } from './materials/materials.module';
import { ApplicationsModule } from './applications/applications.module';
import { TuitionModule } from './tuition/tuition.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    PrismaModule,
    AuditLogsModule,
    AuthModule,
    UsersModule,
    PortalsModule,
    DepartmentsModule,
    EnrollmentsModule,
    ClassesModule,
    ClassroomsModule,
    RecordingsModule,
    MaterialsModule,
    ApplicationsModule,
    TuitionModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
