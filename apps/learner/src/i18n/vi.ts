// The one message file of the learner app (language: vi). No screen writes its own text (arch spine, "UI text").
// The learner is addressed as "bạn" (EXPERIENCE.md, "Voice and microcopy").
import { ERROR_MESSAGES_VI, type ErrorCode } from '@shuoba/shared';

export type ApiErrorCode = ErrorCode | 'NETWORK';

/** Error text per code. Starts from the shared defaults; learner-specific wording can override them here. */
export const errorMessages: Record<ApiErrorCode, string> = {
  ...ERROR_MESSAGES_VI,
  NETWORK: 'Mất kết nối mạng. Kiểm tra wifi hoặc 4G.',
};

/** E01-REQ-07: shown while an identifier is paused; `{minutes}` is the wait, rounded up. */
export const lockedOutMessage = 'Bạn đã nhập sai quá nhiều lần. Hãy thử lại sau {minutes} phút.';

export const vi = {
  appName: 'ShuoBa',
  tagline: '说吧 • Học tiếng Trung đi làm',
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
    forgot: 'Quên mật khẩu?',
    forgotHelp: 'Hãy liên hệ giáo viên để được cấp lại mật khẩu.',
  },
  account: {
    title: 'Tài khoản',
    back: 'Quay lại khoá học',
    fullName: 'Họ và tên',
    username: 'Tên đăng nhập',
    phone: 'Số điện thoại',
    noPhone: 'Chưa có',
    phoneTitle: 'Đổi số điện thoại',
    phoneNew: 'Số điện thoại mới',
    phoneHint: 'Bạn sẽ đăng nhập bằng số mới. Số cũ không dùng để đăng nhập được nữa.',
    phoneSubmit: 'Lưu số điện thoại',
    phoneDone: 'Đã đổi số điện thoại.',
    passwordTitle: 'Đổi mật khẩu',
    passwordCurrent: 'Mật khẩu hiện tại',
    passwordNew: 'Mật khẩu mới',
    passwordConfirm: 'Nhập lại mật khẩu mới',
    passwordSubmit: 'Đổi mật khẩu',
    passwordDone: 'Đã đổi mật khẩu.',
    mismatch: 'Hai mật khẩu chưa giống nhau.',
    saving: 'Đang lưu...',
    logout: 'Đăng xuất',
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
  zalo: {
    title: 'Mở bằng trình duyệt để cài app',
    intro: 'Bạn đang mở link trong Zalo. Zalo không cài được app, hãy mở bằng Chrome (Android) hoặc Safari (iPhone).',
    pointer: 'Chạm vào đây',
    step1: 'Chạm dấu ⋯ ở góc trên bên phải.',
    step2Before: 'Chọn',
    step2Bold: '"Mở bằng trình duyệt"',
    step3: 'Trang ShuoBa mở lại trong Chrome hoặc Safari, rồi làm theo hướng dẫn cài.',
    fallbackHint: 'Không thấy lựa chọn đó? Chạm Sao chép link bên dưới, mở Chrome hoặc Safari rồi dán vào.',
    copy: 'Sao chép link',
    copied: 'Đã sao chép link',
    copyFailed: 'Không sao chép được. Hãy giữ vào link bên dưới để chép:',
    stay: 'Bỏ qua, học luôn ở đây',
  },
  install: {
    title: 'Cài ShuoBa vào điện thoại',
    introAndroid: 'Cài một lần, lần sau chỉ cần chạm vào biểu tượng trên màn hình chính để học.',
    introIos: 'Trên iPhone cần 3 bước trong Safari. Làm một lần là xong.',
    tabAndroid: 'Android',
    tabIos: 'iPhone',
    androidHeading: 'Chỉ cần 2 lần chạm',
    androidStep1: 'Chạm nút Cài ứng dụng bên dưới.',
    androidStep2: 'Trong bảng hiện ra, chạm Cài đặt.',
    phoneDialogNote: 'Bảng này do điện thoại hiện ra',
    manualLink: 'Nút không hoạt động? Xem cách cài thủ công',
    manualHeading: 'Cài thủ công trên Android',
    manualStep1: 'Mở menu ⋮ của Chrome ở góc trên bên phải.',
    manualStep2: 'Chọn "Cài đặt ứng dụng" hoặc "Thêm vào Màn hình chính".',
    manualStep3: 'Chạm Cài đặt rồi mở ShuoBa từ màn hình chính.',
    iosStep1: 'Chạm nút Chia sẻ ở thanh dưới cùng của Safari.',
    iosStep2: 'Kéo xuống, chọn Thêm vào MH chính.',
    iosStep3: 'Chạm Thêm ở góc trên bên phải. Biểu tượng ShuoBa sẽ hiện trên màn hình chính.',
    iosInstalled: 'Đã cài rồi? Hãy mở ShuoBa từ màn hình chính và đăng nhập ở đó.',
    iosShareHint: 'Nút Chia sẻ ở dưới đây',
    button: 'Cài ứng dụng',
    done: 'Đã cài xong! Hãy mở ShuoBa từ màn hình chính và đăng nhập ở đó.',
    skip: 'Bỏ qua, dùng trên trình duyệt',
  },
  tabs: { label: 'Thanh điều hướng', courses: 'Khoá học', review: 'Ôn từ vựng', account: 'Tài khoản' },
  courses: {
    greeting: 'Chào {name}!',
    cohort: 'Lớp {cohort}',
    accessEnd: 'Học đến {date}',
    expiredBadge: 'Hết hạn',
    expiredOn: 'Đã hết hạn {date}',
    expiredClosed: 'Khoá học đã hết hạn ngày {date}. Hãy liên hệ giáo viên để gia hạn.',
    endingSoon: 'Khoá học hết hạn ngày {date}. Hãy báo giáo viên nếu cần gia hạn.',
    empty: 'Bạn chưa có khoá học nào. Hãy liên hệ giáo viên.',
    loadFailed: 'Không tải được khoá học. Hãy thử lại.',
    progress: 'Đã học {done}/{total} bài',
    switchCourse: 'Đổi khoá học',
    switcherTitle: 'Khoá học của tôi',
    switcherHint: 'Chọn khoá để học. Lần sau mở app sẽ vào khoá bạn chọn.',
    switcherClose: 'Đóng',
    viewing: 'Đang xem',
    lessonsTitle: 'Các bài học',
    lessonCount: '{n} bài',
    continueFrom: 'Học tiếp · Bài {n}',
    continue: 'Học tiếp',
    allDone: 'Bạn đã học hết {n} bài. Ôn lại từ vựng nhé',
    reviewWords: 'Ôn từ vựng',
    noLessons: 'Khoá học này chưa có bài nào. Hãy quay lại sau nhé.',
    lessonNumber: 'Bài {n}',
    stateDone: 'Đã học',
    bestScore: 'Cao nhất {n}%',
    stateCurrent: 'Đang học',
    stateOpen: 'Chưa học',
    stateLocked: 'Chưa mở',
    lockedHint: 'Học xong Bài {n} để mở bài này',
    lessonsFailed: 'Không tải được danh sách bài học. Hãy thử lại.',
    orderChanged: 'Giáo viên vừa đổi thứ tự bài học. Hãy chọn bài theo danh sách mới.',
  },
  lesson: {
    loadFailed: 'Không tải được bài học. Hãy thử lại.',
    locked: 'Bài này chưa mở. Hãy học xong bài trước.',
    notFound: 'Không tìm thấy bài học này.',
    back: 'Về khoá học',
  },
  review: {
    title: 'Ôn từ vựng',
    close: 'Đóng phần ôn từ vựng',
    progress: 'Tiến độ lượt ôn',
    loadFailed: 'Không tải được từ vựng. Hãy thử lại.',
    noCourse: 'Khoá học đã hết hạn hoặc chưa có. Hãy quay lại trang khoá học.',
    empty: 'Các bài đã mở chưa có từ nào để ôn. Hãy học thêm bài nhé.',
    toCourse: 'Về khoá học',
    left: 'Còn {n} từ',
    flip: 'Lật thẻ để xem nghĩa',
    flipBack: 'Lật thẻ lại',
    flipHint: 'Chạm vào thẻ để xem nghĩa',
    playWord: 'Nghe {word}',
    audioPending: 'Đang tạo âm thanh',
    audioMissing: 'Chưa có âm thanh',
    audioFailed: 'Không phát được âm thanh. Hãy thử lại.',
    remembered: 'Đã nhớ',
    notRemembered: 'Chưa nhớ',
    roundDone: 'Bạn đã ôn xong lượt này!',
    roundSummary: 'Bạn đã nhớ {n} từ.',
    again: 'Ôn lượt nữa',
  },
  offline: {
    title: 'Chưa kết nối được',
    body: 'Mất kết nối mạng. Kiểm tra wifi hoặc 4G rồi thử lại.',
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
