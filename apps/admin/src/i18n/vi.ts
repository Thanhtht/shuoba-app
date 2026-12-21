// The one message file of the admin website (language: vi). No screen writes its own text (arch spine, "UI text").
import { ERROR_MESSAGES_VI, type ErrorCode } from '@shuoba/shared';

export type ApiErrorCode = ErrorCode | 'NETWORK';

/** Error text per code. Starts from the shared defaults; admin-specific wording can override them here. */
export const errorMessages: Record<ApiErrorCode, string> = {
  ...ERROR_MESSAGES_VI,
  NETWORK: 'Mất kết nối mạng. Kiểm tra wifi hoặc 4G.',
};

/** E01-REQ-07: shown while a login name is paused; `{minutes}` is the wait, rounded up. */
export const lockedOutMessage = 'Bạn đã nhập sai quá nhiều lần. Hãy thử lại sau {minutes} phút.';

export const vi = {
  appName: 'ShuoBa',
  roles: { admin: 'Giáo viên', super_admin: 'Quản trị viên' },
  login: {
    title: 'Đăng nhập quản trị',
    username: 'Tên đăng nhập',
    password: 'Mật khẩu',
    submit: 'Đăng nhập',
    submitting: 'Đang đăng nhập...',
    show: 'Hiện',
    hide: 'Ẩn',
    required: 'Hãy nhập tên đăng nhập và mật khẩu.',
    sessionExpired: 'Phiên đăng nhập đã hết hạn.',
  },
  nav: {
    groupLearners: 'Học viên',
    cohorts: 'Lớp',
    logout: 'Đăng xuất',
    groupAccount: 'Tài khoản',
    changePassword: 'Đổi mật khẩu',
  },
  common: {
    cancel: 'Huỷ',
    close: 'Đóng',
    loading: 'Đang tải...',
    saving: 'Đang lưu...',
    loadFailed: 'Không tải được dữ liệu. Hãy thử lại.',
    retry: 'Thử lại',
    offline: 'Mất kết nối mạng. Kiểm tra wifi hoặc 4G.',
    discardTitle: 'Bỏ thay đổi?',
    discardBody: 'Các thông tin bạn vừa nhập sẽ bị mất.',
    discardConfirm: 'Bỏ thay đổi',
    keepEditing: 'Tiếp tục nhập',
  },
  cohorts: {
    title: 'Lớp',
    subtitle: 'Danh sách lớp của trung tâm',
    createCourse: 'Tạo khoá học',
    createCohort: 'Tạo lớp',
    addLearner: 'Thêm học viên',
    emptyTitle: 'Chưa có lớp nào. Tạo lớp đầu tiên',
    emptyNeedCourse: 'Chưa có khoá học nào. Hãy tạo khoá học trước, rồi tạo lớp.',
    columns: { name: 'Lớp', course: 'Khoá học', endDate: 'Học đến', learners: 'Học viên' },
    coursesTitle: 'Khoá học',
    coursesEmpty: 'Chưa có khoá học nào.',
    toastCourseCreated: 'Đã tạo khoá học.',
    toastCohortCreated: 'Đã tạo lớp.',
  },
  courseForm: {
    title: 'Tạo khoá học',
    sectionTitle: 'Thông tin khoá học',
    name: 'Tên khoá học',
    namePlaceholder: 'Tiếng Trung nhà máy – Cơ bản',
    nameRequired: 'Hãy nhập tên khoá học.',
    submit: 'Tạo khoá học',
  },
  cohortForm: {
    title: 'Tạo lớp',
    sectionTitle: 'Thông tin lớp',
    name: 'Tên lớp',
    namePlaceholder: 'K12',
    nameRequired: 'Hãy nhập tên lớp.',
    course: 'Khoá học',
    coursePlaceholder: 'Chọn khoá học',
    courseRequired: 'Hãy chọn khoá học.',
    endDate: 'Học đến ngày',
    endDateRequired: 'Hãy chọn ngày kết thúc.',
    noCourses: 'Chưa có khoá học nào. Hãy tạo khoá học trước.',
    submit: 'Tạo lớp',
  },
  learnerForm: {
    title: 'Tạo tài khoản học viên',
    sectionInfo: 'Thông tin học viên',
    sectionAccess: 'Quyền học',
    fullName: 'Họ và tên',
    phone: 'Số điện thoại',
    username: 'Tên đăng nhập',
    usernameHint: 'Tên đăng nhập không đổi được sau khi tạo. Chỉ dùng chữ không dấu, số và . _ -',
    cohort: 'Lớp',
    cohortPlaceholder: 'Chọn lớp',
    cohortRequired: 'Hãy chọn lớp.',
    accessEnd: 'Hết hạn học',
    accessEndFollowsCohort: '{date} (theo lớp)',
    noCohorts: 'Chưa có lớp nào. Hãy tạo lớp trước.',
    submit: 'Tạo tài khoản',
  },
  changePassword: {
    title: 'Đổi mật khẩu',
    subtitle: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
    current: 'Mật khẩu hiện tại',
    next: 'Mật khẩu mới',
    confirm: 'Nhập lại mật khẩu mới',
    mismatch: 'Hai mật khẩu mới chưa giống nhau.',
    required: 'Hãy nhập mật khẩu hiện tại.',
    submit: 'Đổi mật khẩu',
    submitting: 'Đang đổi...',
    done: 'Đã đổi mật khẩu.',
  },
  oneTimePassword: {
    title: 'Tài khoản đã được tạo',
    intro: 'Mật khẩu một lần chỉ hiện ở đây một lần. Hãy sao chép và gửi cho học viên qua Zalo trước khi đóng.',
    username: 'Tên đăng nhập',
    phone: 'Số điện thoại',
    password: 'Mật khẩu một lần',
    copy: 'Sao chép',
    copied: 'Đã sao chép',
    close: 'Đã gửi cho học viên, đóng',
    shareText: 'Tên đăng nhập: {username}\nSố điện thoại: {phone}\nMật khẩu một lần: {password}',
  },
};

/** Fills `{name}` placeholders in a message. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}

/** `2027-06-30` becomes `30/06/2027` (no time zone maths: the value is a plain date). */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
}
