export enum RoleName {
  SUPER_ADMIN = 'SUPER_ADMIN',
  SCHOOL_ADMIN = 'SCHOOL_ADMIN',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  INACTIVE = 'INACTIVE',
}

export enum ClassType {
  ONE_TO_ONE = 'ONE_TO_ONE',
  GROUP = 'GROUP',
}

export enum ClassStatus {
  SCHEDULED = 'SCHEDULED',
  LIVE = 'LIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum SessionStatus {
  PENDING = 'PENDING',
  LIVE = 'LIVE',
  COMPLETED = 'COMPLETED',
  INTERRUPTED = 'INTERRUPTED',
  FAILED = 'FAILED',
}

export enum RecordingStatus {
  PENDING = 'PENDING',
  RECORDING = 'RECORDING',
  UPLOADING = 'UPLOADING',
  FINALIZED = 'FINALIZED',
  FAILED = 'FAILED',
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  status: UserStatus;
  hasPassword?: boolean;
  roles: RoleName[];
}
