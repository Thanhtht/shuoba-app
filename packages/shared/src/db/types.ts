// Database types for the tables of story 1.
// Hand-written placeholder that mirrors supabase/migrations; replace it with the generated file:
//   supabase gen types typescript --local > packages/shared/src/db/types.ts
export type AccountRole = 'learner' | 'admin' | 'super_admin';
export type AccountStatus = 'active' | 'locked' | 'anonymized';
export type ActiveHidden = 'active' | 'hidden';
export type EnrollmentStatus = 'active' | 'removed';

/** Note: no password or hash column exists on `accounts` (BR-05). */
export interface AccountRow {
  id: string;
  center_id: string;
  role: AccountRole;
  full_name: string;
  username: string;
  phone: string | null;
  status: AccountStatus;
  device_limit: number;
  must_set_password: boolean;
  created_via: 'admin';
  created_by: string | null;
  created_at: string;
  anonymized_at: string | null;
}

export interface CourseRow {
  id: string;
  center_id: string;
  name: string;
  status: ActiveHidden;
  created_at: string;
}

export interface CohortRow {
  id: string;
  center_id: string;
  course_id: string;
  name: string;
  end_date: string;
  status: ActiveHidden;
  created_at: string;
}

export interface EnrollmentRow {
  id: string;
  center_id: string;
  account_id: string;
  course_id: string;
  cohort_id: string | null;
  access_end_date: string;
  status: EnrollmentStatus;
  created_via: 'admin';
  created_at: string;
}

/** Row returned by the `get_my_courses()` SQL function. */
export interface MyCourseRow {
  enrollment_id: string;
  course_id: string;
  course_name: string;
  cohort_id: string | null;
  cohort_name: string | null;
  access_end_date: string;
  is_expired: boolean;
  days_left: number;
}
