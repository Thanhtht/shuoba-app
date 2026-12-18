// The one message file of the learner app (language: vi). No screen writes its own text (arch spine, "UI text").
// The learner is addressed as "bạn" (EXPERIENCE.md, "Voice and microcopy").
import { ERROR_MESSAGES_VI, type ErrorCode } from '@shuoba/shared';

export type ApiErrorCode = ErrorCode | 'NETWORK';

/** Error text per code. Starts from the shared defaults; learner-specific wording can override them here. */
export const errorMessages: Record<ApiErrorCode, string> = {
  ...ERROR_MESSAGES_VI,
  NETWORK: 'Mất kết nối mạng. Kiểm tra wifi hoặc 4G.',
};

export const vi = {
  appName: 'ShuoBa',
  tagline: '說吧 • Học tiếng Trung đi làm',
  common: {
    loading: 'Đang tải...',
    retry: 'Thử lại',
    offline: 'Mất kết nối mạng. Kiểm tra wifi hoặc 4G.',
    show: 'Hiện',
    hide: 'Ẩn',
  },
  login: {
    title: 'Đăng nhập',
    identifier: 'Tên đăng nhập hoặc số điện thoại',
    password: 'Mật khẩu',
    firstTimeHint: 'Lần đầu đăng nhập? Dùng mật khẩu giáo viên gửi cho bạn qua Zalo.',
    submit: 'Đăng nhập',
    submitting: 'Đang đăng nhập...',
    required: 'Hãy nhập tên đăng nhập hoặc số điện thoại và mật khẩu.',
  },
  setPassword: {
    title: 'Tạo mật khẩu của bạn',
    intro: 'Hãy đặt mật khẩu riêng để dùng từ lần sau. Mật khẩu có ít nhất 6 ký tự.',
    current: 'Mật khẩu giáo viên gửi',
    next: 'Mật khẩu mới',
    confirm: 'Nhập lại mật khẩu mới',
    mismatch: 'Hai mật khẩu chưa giống nhau.',
    submit: 'Lưu mật khẩu',
    submitting: 'Đang lưu...',
  },
  courses: {
    title: 'Khoá học của tôi',
    greeting: 'Chào {name}!',
    cohort: 'Lớp {cohort}',
    accessEnd: 'Học đến {date}',
    expiredBadge: 'Hết hạn',
    expiredOn: 'Đã hết hạn {date}',
    empty: 'Bạn chưa có khoá học nào. Hãy liên hệ giáo viên.',
    loadFailed: 'Không tải được khoá học. Hãy thử lại.',
    logout: 'Đăng xuất',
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
