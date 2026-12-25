// Error codes shared by the Edge Functions, the SQL layer and both apps (E01 arch-epic, "Story seam contracts").
// Every error to an app has the shape { code, message }. `message` is the Vietnamese default text;
// the apps may replace it with their own `vi` message file entry, keyed by `code`.

export const ERROR_CODES = [
  'INVALID_CREDENTIALS',
  'LOCKED_OUT',
  'WRONG_APP',
  'ACCOUNT_LOCKED',
  'SESSION_ENDED',
  'PASSWORD_TOO_SHORT',
  'PASSWORD_SAME_AS_OLD',
  'USERNAME_INVALID',
  'USERNAME_TAKEN',
  'PHONE_INVALID',
  'PHONE_TAKEN',
  'FULL_NAME_REQUIRED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFIRMATION_MISMATCH',
  'BAD_REQUEST',
  'LESSON_EMPTY',
  'LAST_CONTENT',
  'LESSON_WAS_PUBLISHED',
  'ORDER_CHANGED',
  'NOTES_CHANGED',
  'COURSE_HIDDEN',
  'UPLOAD_IN_PROGRESS',
  'VIDEO_TOO_LARGE',
  'VIDEO_FILE_MISSING',
  'VOCABULARY_INVALID',
  'AUDIO_FILE_MISSING',
  'TTS_LIMIT_REACHED',
  'QUESTION_INVALID',
  'LESSON_LOCKED',
  'LESSON_HAS_QUESTIONS',
  'QUESTIONS_CHANGED',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface AppError {
  code: ErrorCode;
  message: string;
  /** Only for LOCKED_OUT: seconds until the identifier may try again. */
  retry_after_seconds?: number;
}

/** Default Vietnamese text per error code. */
export const ERROR_MESSAGES_VI: Record<ErrorCode, string> = {
  INVALID_CREDENTIALS: 'Sai tên đăng nhập hoặc mật khẩu',
  LOCKED_OUT: 'Bạn đã nhập sai quá nhiều lần. Hãy thử lại sau ít phút.',
  WRONG_APP: 'Tài khoản này không dùng được ở đây.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị tạm khoá. Hãy liên hệ giáo viên.',
  SESSION_ENDED:
    'Tài khoản vừa đăng nhập trên điện thoại khác. Hãy đăng nhập lại nếu đây là điện thoại của bạn.',
  PASSWORD_TOO_SHORT: 'Mật khẩu phải có ít nhất 6 ký tự.',
  PASSWORD_SAME_AS_OLD: 'Mật khẩu mới không được trùng mật khẩu cũ.',
  USERNAME_INVALID:
    'Tên đăng nhập gồm 3 đến 30 ký tự: chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.',
  USERNAME_TAKEN: 'Tên đăng nhập này đã có người dùng.',
  PHONE_INVALID: 'Số điện thoại không hợp lệ.',
  PHONE_TAKEN: 'Số điện thoại này đã có người dùng.',
  FULL_NAME_REQUIRED: 'Hãy nhập họ và tên.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  NOT_FOUND: 'Không tìm thấy dữ liệu.',
  CONFIRMATION_MISMATCH: 'Tên đăng nhập xác nhận không khớp.',
  BAD_REQUEST: 'Yêu cầu không hợp lệ.',
  LESSON_EMPTY: 'Bài học chưa có nội dung. Hãy thêm video, từ vựng hoặc ghi chú trước khi đăng.',
  LAST_CONTENT: 'Bài đã đăng cần giữ ít nhất một loại nội dung. Nếu muốn bỏ hết, hãy ẩn bài.',
  LESSON_WAS_PUBLISHED: 'Bài này đã từng đăng nên không xoá được. Hãy ẩn bài thay vì xoá.',
  ORDER_CHANGED: 'Danh sách vừa được người khác thay đổi. Hãy tải lại trang rồi sắp xếp lại.',
  NOTES_CHANGED: 'Giáo viên khác vừa lưu ghi chú của bài này.',
  COURSE_HIDDEN: 'Khoá học này đang bị ẩn nên không dùng được cho lớp mới.',
  UPLOAD_IN_PROGRESS: 'Bài học đang có video tải lên dở dang. Hãy đợi tải xong, hoặc huỷ video đó, rồi mới đăng bài.',
  VIDEO_TOO_LARGE: 'Video lớn hơn dung lượng cho phép. Hãy nén video bằng HandBrake (xem hướng dẫn cạnh nút tải lên) rồi tải lại.',
  VIDEO_FILE_MISSING: 'Chưa thấy tệp video trên máy chủ. Hãy chọn lại đúng tệp đó rồi bấm "Tải tiếp".',
  VOCABULARY_INVALID: 'Danh sách từ chưa hợp lệ: mỗi từ cần có Hán tự (có chữ Hán), pinyin và nghĩa. Hãy sửa các dòng đỏ rồi lưu lại.',
  AUDIO_FILE_MISSING: 'Chưa thấy tệp ghi âm trên máy chủ. Hãy chọn lại tệp rồi thử lại.',
  TTS_LIMIT_REACHED: 'Đã đủ hạn mức âm thanh tự tạo của tháng này. Các từ vẫn được lưu và chờ tạo âm thanh. Hãy thử lại đầu tháng sau hoặc báo cho quản trị để nâng hạn mức.',
  QUESTION_INVALID: 'Câu hỏi chưa hợp lệ: cần có nội dung câu hỏi, 2 đến 4 đáp án khác nhau (không để trống) và một đáp án đúng.',
  LESSON_LOCKED: 'Bài này chưa mở. Hãy học xong bài trước.',
  LESSON_HAS_QUESTIONS: 'Bài này có phần kiểm tra nên chưa đánh dấu học xong được.',
  QUESTIONS_CHANGED: 'Câu hỏi vừa được cập nhật',
  INTERNAL_ERROR: 'Đã có lỗi xảy ra. Hãy thử lại sau.',
};

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value);
}

export function makeError(code: ErrorCode, extra?: { retry_after_seconds?: number }): AppError {
  return { code, message: ERROR_MESSAGES_VI[code], ...extra };
}
