import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional().default(''),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128),
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().min(2).max(120),
  roles: z.array(z.enum(['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT'])).min(1),
});

export const updateUserSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  roles: z.array(z.enum(['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT'])).min(1),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
});

export const updateUserRolesSchema = z.object({
  roles: z.array(z.enum(['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT'])).min(1),
});

export const createClassSchema = z.object({
  subjectId: z.string().uuid(),
  teacherId: z.string().uuid(),
  classType: z.enum(['ONE_TO_ONE', 'GROUP']),
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().int().min(15).max(180),
  studentIds: z.array(z.string().uuid()).min(1).max(3, 'Maximum 3 students per class'),
});

export const createDepartmentSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(300).optional(),
});

export const createSubjectSchema = z.object({
  departmentId: z.string().uuid(),
  name: z.string().min(2).max(100),
  description: z.string().max(300).optional(),
});

export const assignTeacherDepartmentSchema = z.object({
  teacherId: z.string().uuid(),
  departmentId: z.string().uuid(),
});

export const enrollStudentSchema = z.object({
  studentId: z.string().uuid(),
  subjectId: z.string().uuid(),
  teacherId: z.string().uuid(),
});

export const updateClassStatusSchema = z.object({
  status: z.enum(['SCHEDULED', 'CANCELLED', 'COMPLETED']),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type UpdateUserRolesInput = z.infer<typeof updateUserRolesSchema>;
export type CreateClassInput = z.infer<typeof createClassSchema>;
export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type AssignTeacherDepartmentInput = z.infer<typeof assignTeacherDepartmentSchema>;
export type EnrollStudentInput = z.infer<typeof enrollStudentSchema>;
export type UpdateClassStatusInput = z.infer<typeof updateClassStatusSchema>;
