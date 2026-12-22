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
    learners: 'Danh sách học viên',
    audit: 'Nhật ký thao tác',
    admins: 'Tài khoản quản trị',
    logout: 'Đăng xuất',
    groupSystem: 'Hệ thống',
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
    hide: 'Ẩn lớp',
    hideTitle: 'Ẩn lớp {name}?',
    hideBody: 'Lớp sẽ biến mất khỏi danh sách. Học viên và dữ liệu học vẫn được giữ nguyên.',
    hideConfirm: 'Ẩn lớp',
    toastHidden: 'Đã ẩn lớp.',
  },
  learners: {
    title: 'Danh sách học viên',
    subtitle: 'Tìm học viên, xem quyền học và quản lý tài khoản',
    search: 'Tên, tên đăng nhập hoặc số điện thoại',
    add: 'Thêm học viên',
    filterCohort: 'Lớp',
    filterStatus: 'Trạng thái',
    count: '{count} học viên',
    edit: 'Sửa',
    allCohorts: 'Tất cả lớp',
    allStatuses: 'Mọi trạng thái',
    columns: { name: 'Học viên', username: 'Tên đăng nhập', phone: 'Số điện thoại', cohorts: 'Lớp', status: 'Trạng thái' },
    status: { active: 'Đang học', locked: 'Đã khoá', anonymized: 'Đã xoá' },
    empty: 'Chưa có học viên nào.',
    noMatch: 'Không có học viên nào khớp.',
    noCohort: '—',
    open: 'Xem',
  },
  learnerDetail: {
    back: '← Danh sách học viên',
    notFound: 'Không tìm thấy học viên này.',
    info: 'Thông tin tài khoản',
    username: 'Tên đăng nhập',
    phone: 'Số điện thoại',
    status: 'Trạng thái',
    deviceLimit: 'Số điện thoại được dùng cùng lúc',
    enrollments: 'Khoá học và quyền học',
    noEnrollments: 'Học viên chưa thuộc lớp nào.',
    columns: { course: 'Khoá học', cohort: 'Lớp', endDate: 'Học đến', state: 'Tình trạng' },
    stateActive: 'Đang học',
    stateExpired: 'Hết hạn',
    stateRemoved: 'Đã gỡ',
    changeDate: 'Đổi ngày hết hạn',
    remove: 'Gỡ khỏi lớp',
    newEndDate: 'Ngày hết hạn mới',
    save: 'Lưu',
    addToCohort: 'Thêm vào lớp khác',
    pickCohort: 'Chọn lớp',
    add: 'Thêm',
    actions: 'Thao tác tài khoản',
    editName: 'Sửa họ tên',
    resetPassword: 'Cấp lại mật khẩu',
    changeDeviceLimit: 'Đổi số điện thoại',
    lock: 'Khoá tài khoản',
    unlock: 'Mở khoá tài khoản',
    anonymize: 'Xoá tài khoản',
    toastDone: 'Đã lưu.',
  },
  confirm: {
    yes: 'Xác nhận',
    resetTitle: 'Cấp lại mật khẩu?',
    resetBody: 'Học viên bị đăng xuất khỏi mọi điện thoại và phải đặt mật khẩu mới ở lần đăng nhập sau. Mật khẩu một lần chỉ hiện một lần.',
    dateTitle: 'Đổi ngày hết hạn?',
    dateBody: 'Ngày hết hạn mới là {date}. Học viên thấy thay đổi ngay.',
    removeTitle: 'Gỡ học viên khỏi lớp?',
    removeBody: 'Học viên mất quyền vào khoá học {course} ngay lập tức. Dữ liệu học vẫn được giữ.',
    nameTitle: 'Sửa họ tên học viên?',
    nameBody: 'Họ tên mới sẽ hiện ở mọi nơi. Tên đăng nhập không đổi.',
    nameField: 'Họ và tên',
    deviceTitle: 'Đổi số điện thoại được dùng cùng lúc?',
    deviceBody: 'Giới hạn mới là {count} điện thoại, áp dụng từ lần đăng nhập sau của học viên.',
    deviceInvalid: 'Hãy nhập số từ 1 trở lên.',
    lockTitle: 'Khoá tài khoản?',
    lockBody: 'Học viên bị đăng xuất ngay và không đăng nhập lại được cho đến khi bạn mở khoá. Dữ liệu học vẫn được giữ.',
    unlockTitle: 'Mở khoá tài khoản?',
    unlockBody: 'Học viên đăng nhập lại được bằng mật khẩu hiện tại.',
    anonymizeTitle: 'Xoá tài khoản học viên?',
    anonymizeBody:
      'Tên, số điện thoại và tên đăng nhập sẽ bị xoá vĩnh viễn. Dữ liệu học vẫn được giữ dưới tên "Học viên đã xoá". Gõ tên đăng nhập {username} để xác nhận.',
    anonymizeField: 'Tên đăng nhập',
    enrollTitle: 'Thêm vào lớp {name}?',
  },
  resetDialog: {
    title: 'Mật khẩu mới đã sẵn sàng',
    intro: 'Mật khẩu một lần chỉ hiện ở đây một lần. Hãy sao chép và gửi cho học viên qua Zalo trước khi đóng.',
  },
  audit: {
    title: 'Nhật ký thao tác',
    subtitle: '200 thao tác gần nhất của trung tâm',
    columns: { time: 'Thời gian', teacher: 'Người thực hiện', action: 'Thao tác', learner: 'Tài khoản' },
    empty: 'Chưa có thao tác nào.',
    unknown: '—',
    actions: {
      account_created: 'Tạo tài khoản',
      password_reset: 'Cấp lại mật khẩu',
      device_limit_changed: 'Đổi số điện thoại được dùng cùng lúc',
      access_end_date_changed: 'Đổi ngày hết hạn',
      enrollment_added: 'Thêm vào lớp',
      enrollment_removed: 'Gỡ khỏi lớp',
      account_locked: 'Khoá tài khoản',
      account_unlocked: 'Mở khoá tài khoản',
      account_anonymized: 'Xoá tài khoản',
      cohort_hidden: 'Ẩn lớp',
      course_hidden: 'Ẩn khoá học',
    } as Record<string, string>,
  },
  admins: {
    title: 'Tài khoản quản trị',
    subtitle: 'Tài khoản đăng nhập trang quản trị của giáo viên và quản trị viên',
    create: 'Tạo tài khoản giáo viên',
    empty: 'Chưa có tài khoản quản trị nào.',
    columns: { name: 'Họ tên', username: 'Tên đăng nhập', role: 'Vai trò', status: 'Trạng thái' },
    status: { active: 'Đang hoạt động', locked: 'Đã khoá', anonymized: 'Đã xoá' } as Record<string, string>,
    lock: 'Khoá',
    unlock: 'Mở khoá',
    resetPassword: 'Cấp lại mật khẩu',
    lockTitle: 'Khoá tài khoản {name}?',
    lockBody: 'Tài khoản sẽ bị đăng xuất ngay và không đăng nhập được cho đến khi bạn mở khoá.',
    unlockTitle: 'Mở khoá tài khoản {name}?',
    unlockBody: 'Tài khoản sẽ đăng nhập lại được.',
    resetTitle: 'Cấp lại mật khẩu cho {name}?',
    resetBody: 'Mật khẩu cũ sẽ không dùng được nữa và tài khoản bị đăng xuất. Mật khẩu mới chỉ hiện một lần.',
    toastDone: 'Đã lưu.',
    form: {
      title: 'Tạo tài khoản giáo viên',
      fullName: 'Họ tên',
      username: 'Tên đăng nhập',
      usernameHint: 'Chữ thường, số, dấu chấm hoặc gạch dưới. Không đổi được sau khi tạo.',
      submit: 'Tạo tài khoản',
    },
    created: {
      title: 'Tài khoản giáo viên đã được tạo',
      intro: 'Mật khẩu một lần chỉ hiện ở đây một lần. Hãy sao chép và gửi cho giáo viên trước khi đóng. Giáo viên sẽ đặt mật khẩu riêng ở lần đăng nhập đầu.',
      close: 'Đã gửi cho giáo viên, đóng',
    },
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
    firstLogin: 'Đây là lần đăng nhập đầu tiên. Hãy đặt mật khẩu riêng của bạn để tiếp tục.',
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

/** `2027-06-30T08:15:00Z` becomes `30/06/2027 15:15` in Vietnam time. */
export function formatDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
}

/** `2027-06-30` becomes `30/06/2027` (no time zone maths: the value is a plain date). */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
}

/** Shows a stored +84 number the way teachers write it: 0912 345 678 (mockup Admin-list). Other numbers stay as stored. */
export function formatPhone(phone: string | null): string {
  if (!phone) return '—';
  const local = phone.startsWith('+84') ? `0${phone.slice(3)}` : phone;
  return /^0\d{9}$/.test(local) ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : phone;
}
