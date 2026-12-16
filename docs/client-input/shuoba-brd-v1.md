# ShuoBa – Tài liệu nghiệp vụ (BRD)

Dec 15, 2026 @Dũng Khuất Tuấn

ShuoBa (说吧) là app trên điện thoại giúp công nhân Việt Nam học tiếng
Trung dùng trong nhà máy, qua video bài giảng, video tình huống, từ vựng
và bài kiểm tra ngắn. Học viên chỉ dùng được app sau khi đăng ký khoá
học và được trung tâm cấp tài khoản.

## 1. Phạm vi

Bản 1 tập trung vào một việc: học viên đã đăng ký xem được bài học của
khoá mình trên điện thoại, và trung tâm quản lý được nội dung, tài
khoản, tiến độ.

**Trong phạm vi bản 1**

- Đăng nhập bằng tài khoản trung tâm cấp, bắt buộc đổi mật khẩu lần đầu.

- Khoá học gồm nhiều bài; mỗi bài có video bài giảng, video tình huống,
  từ vựng và bài kiểm tra trắc nghiệm cuối bài.

- Theo dõi tiến độ học và điểm kiểm tra của từng học viên.

- Trang quản trị trên cùng app: quản lý khoá, bài, video, từ vựng, câu
  hỏi, học viên.

- Cài ra màn hình chính Android và iPhone (PWA), giao diện tiếng Việt.

**Ngoài phạm vi bản 1 (để sau)**

- Học viên tự đăng ký và thanh toán học phí trong app.

- Xem video khi không có mạng (tải về máy).

- Thông báo đẩy nhắc lịch học.

- Luyện nói có chấm phát âm, chat với giáo viên.

- Đưa lên App Store và Google Play dưới dạng app gốc.

## 2. Vai trò người dùng

App có hai vai trò. Không có người dùng vãng lai: mọi tài khoản đều do
quản trị viên tạo.

| Vai trò       | Là ai                                               | Dùng thiết bị              | Được làm gì                                                                                                               | Không được làm gì                                                                    |
|---------------|-----------------------------------------------------|----------------------------|---------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------|
| Học viên      | Công nhân nhà máy đã đăng ký khoá học tại trung tâm | Điện thoại Android, iPhone | Xem khoá được gán, học bài, nghe phát âm, làm bài kiểm tra, xem tiến độ của mình, đổi mật khẩu                            | Xem khoá chưa được gán, xem đáp án trước khi nộp, tải video về máy, tự tạo tài khoản |
| Quản trị viên | Chủ trung tâm hoặc giáo viên                        | Điện thoại hoặc máy tính   | Mọi thao tác của học viên, cộng: quản lý khoá, bài, video, từ vựng, câu hỏi, tài khoản học viên, xem tiến độ mọi học viên | Xem mật khẩu học viên đã đặt (chỉ cấp lại được)                                      |

## 3. Quy trình nghiệp vụ

<img src="shuoba-brd-v1-process-flow.png" style="width:6in;height:4.27678in"
alt="Quy trình từ đăng ký đến hoàn thành bài học · 2 vai trò" />

Quy trình từ đăng ký đến hoàn thành bài học · 2 vai trò

Học viên đăng ký tại trung tâm, quản trị viên cấp tài khoản và gửi qua
Zalo, học viên đổi mật khẩu rồi vào học. Mỗi bài kết thúc bằng bài kiểm
tra; chưa đạt thì ôn lại và làm lại, đạt thì bài được ghi vào tiến độ mà
quản trị viên xem được.

## 4. Yêu cầu chức năng

Bản 1 gồm 22 chức năng, trong đó 19 chức năng bắt buộc. Cột tiêu chí
chấp nhận là điều kiện để nghiệm thu từng chức năng.

### 4.1 Phía học viên

| Mã    | Chức năng               | Tiêu chí chấp nhận                                                                                                                                                     | Ưu tiên    |
|-------|-------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------|
| HV-01 | Đăng nhập               | Nhập tên đăng nhập và mật khẩu; sai thì báo "Sai tên đăng nhập hoặc mật khẩu"; lần sau mở app vẫn đăng nhập sẵn                                                        |  Bắt buộc  |
| HV-02 | Đổi mật khẩu lần đầu    | Tài khoản mới hoặc vừa được cấp lại mật khẩu phải đổi mật khẩu trước khi vào bất kỳ màn hình nào khác                                                                  |  Bắt buộc  |
| HV-03 | Đổi mật khẩu, đăng xuất | Đổi mật khẩu bất cứ lúc nào ở mục Tài khoản; đăng xuất quay về màn hình đăng nhập                                                                                      |  Bắt buộc  |
| HV-04 | Khoá học của tôi        | Chỉ hiện khoá được gán; mỗi khoá có thanh tiến độ "Đã học x/y bài"                                                                                                     |  Bắt buộc  |
| HV-05 | Danh sách bài học       | Bài theo thứ tự; bài đã học có dấu ✓; hiện điểm kiểm tra cao nhất nếu đã làm; bài chưa mở có biểu tượng khoá và không bấm vào được (BR-14)                             |  Bắt buộc  |
| HV-06 | Xem video bài giảng     | Phát ngay trong app, tua được, phóng to toàn màn hình; không có nút tải về                                                                                             |  Bắt buộc  |
| HV-07 | Xem video tình huống    | Như HV-06, tách thành tab riêng                                                                                                                                        |  Bắt buộc  |
| HV-08 | Từ vựng                 | Thẻ gồm Hán tự, pinyin, nghĩa tiếng Việt; chạm vào thẻ thì đọc phát âm tiếng Trung                                                                                     |  Bắt buộc  |
| HV-09 | Bài kiểm tra cuối bài   | Trả lời hết mới được nộp; sau khi nộp hiện điểm, tô xanh đáp án đúng, đỏ đáp án sai; làm lại không giới hạn                                                            |  Bắt buộc  |
| HV-10 | Đánh dấu đã học         | Bài có kiểm tra: tự hoàn thành khi đạt từ 80%, không có nút đánh dấu. Bài không có kiểm tra: nút "Đã học xong". Nút "Bài tiếp theo" chỉ hiện khi bài này đã hoàn thành |  Bắt buộc  |
| HV-11 | Hướng dẫn cài app       | Trang hướng dẫn thêm vào màn hình chính cho iPhone và Android                                                                                                          |  Nên có    |

### 4.2 Phía quản trị

| Mã    | Chức năng              | Tiêu chí chấp nhận                                                                                                   | Ưu tiên    |
|-------|------------------------|----------------------------------------------------------------------------------------------------------------------|------------|
| QT-01 | Quản lý khoá học       | Tạo, sửa, xoá khoá; đặt tên, mô tả, thứ tự hiển thị; xoá khoá phải xác nhận                                          |  Bắt buộc  |
| QT-02 | Quản lý bài học        | Tạo, sửa, xoá bài trong khoá; thấy số video, số từ, số câu hỏi của mỗi bài                                           |  Bắt buộc  |
| QT-03 | Tải video              | Chọn loại (bài giảng hoặc tình huống), nhập tiêu đề, chọn file; hiện % đang tải; xem thử, sửa tiêu đề, xoá           |  Bắt buộc  |
| QT-04 | Nhập từ vựng           | Dán nhiều dòng, mỗi dòng gồm Hán tự, pinyin, nghĩa ngăn bằng dấu gạch đứng; lưu là thay toàn bộ danh sách cũ của bài |  Bắt buộc  |
| QT-05 | Soạn câu hỏi           | Câu hỏi có 2–4 đáp án, chọn 1 đáp án đúng; sửa, xoá                                                                  |  Bắt buộc  |
| QT-06 | Tạo tài khoản học viên | Nhập họ tên, tên đăng nhập, chọn khoá; app tự sinh mật khẩu tạm 8 ký tự; hiện thông tin để sao chép gửi học viên     |  Bắt buộc  |
| QT-07 | Gán khoá               | Tích chọn hoặc bỏ khoá cho từng học viên                                                                             |  Bắt buộc  |
| QT-08 | Cấp lại mật khẩu       | Sinh mật khẩu tạm mới; học viên phải đổi lại ở lần đăng nhập tiếp theo                                               |  Bắt buộc  |
| QT-09 | Xem tiến độ học viên   | Theo từng khoá: bài đã học, ngày hoàn thành, điểm kiểm tra cao nhất                                                  |  Bắt buộc  |
| QT-10 | Tìm, sửa, xoá học viên | Tìm theo tên hoặc tên đăng nhập; sửa họ tên; xoá tài khoản kèm tiến độ, phải xác nhận                                |  Nên có    |
| QT-11 | Xem như học viên       | Mở bài học ở giao diện học viên để kiểm tra trước khi gửi                                                            |  Nên có    |

## 5. Quy tắc nghiệp vụ

Các quy tắc này áp dụng ở máy chủ, nên học viên không thể vượt qua bằng
cách sửa app.

| Mã    | Nhóm            | Quy tắc                                                                                                                                                                                                                                                                              |
|-------|-----------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-01 | Tài khoản       | Chỉ quản trị viên tạo được tài khoản. App không có nút tự đăng ký. Chỉ có một vai trò quản trị, không phân quyền giáo viên.                                                                                                                                                          |
| BR-02 | Tài khoản       | Tên đăng nhập dài 3–30 ký tự, chỉ gồm chữ không dấu, số và các ký tự . \_ -; không trùng; không phân biệt hoa thường. Học viên không cần email. Một tài khoản được đăng nhập trên nhiều thiết bị cùng lúc.                                                                           |
| BR-03 | Mật khẩu        | Tối thiểu 6 ký tự. Mật khẩu tạm do app sinh gồm 8 ký tự, bỏ các ký tự dễ nhầm như 0, O, 1, l.                                                                                                                                                                                        |
| BR-04 | Mật khẩu        | Tài khoản mới và tài khoản vừa được cấp lại mật khẩu bị buộc đổi mật khẩu ở lần đăng nhập kế tiếp. Mật khẩu mới phải khác mật khẩu cũ.                                                                                                                                               |
| BR-05 | Mật khẩu        | Quản trị viên không xem được mật khẩu học viên đã đặt, chỉ cấp lại được.                                                                                                                                                                                                             |
| BR-06 | Quyền xem       | Học viên chỉ thấy khoá học, bài học, video, từ vựng, câu hỏi thuộc khoá mình được gán. Bỏ gán khoá thì mất quyền xem ngay. Khoá học không có thời hạn.                                                                                                                               |
| BR-07 | Video           | Video lưu ở kho riêng tư. App chỉ cấp đường link tạm có hạn 3 giờ cho người có quyền xem; link hết hạn thì không mở được.                                                                                                                                                            |
| BR-08 | Video           | Mỗi bài có thể có nhiều video, mỗi video thuộc một loại: bài giảng hoặc tình huống. Dung lượng mỗi file tối đa 50 MB ở gói miễn phí.                                                                                                                                                 |
| BR-09 | Kiểm tra        | Đáp án đúng lưu riêng; học viên chỉ thấy đáp án sau khi nộp. Bài được chấm ở máy chủ.                                                                                                                                                                                                |
| BR-10 | Kiểm tra        | Điểm = số câu đúng / tổng số câu. Lưu mọi lần làm; danh sách bài và trang tiến độ hiện điểm cao nhất.                                                                                                                                                                                |
| BR-11 | Tiến độ         | Bài có bài kiểm tra chỉ được tính "đã học" khi đạt từ 80% số câu đúng. Bài không có bài kiểm tra được tính "đã học" khi học viên bấm "Đã học xong". Học viên không bỏ được trạng thái đã học.                                                                                        |
| BR-12 | Tiến độ         | Tiến độ khoá = số bài đã học / tổng số bài trong khoá.                                                                                                                                                                                                                               |
| BR-13 | Xoá dữ liệu     | Xoá khoá học thì xoá luôn bài học, video, từ vựng, câu hỏi và tiến độ liên quan. Xoá học viên thì xoá luôn tiến độ và điểm. Mọi thao tác xoá phải xác nhận.                                                                                                                          |
| BR-14 | Học theo thứ tự | Trong một khoá, bài đầu tiên luôn mở; mỗi bài sau chỉ mở khi bài liền trước đã "đã học". Bài bị khoá không xem được video, từ vựng, câu hỏi, chặn ở máy chủ. Quản trị viên xem được mọi bài. Thêm bài mới vào giữa khoá thì bài đó và các bài sau khoá lại với học viên chưa học nó. |

## 6. Dữ liệu chính

Hệ thống lưu 9 nhóm dữ liệu. Khoá học chứa bài học; bài học chứa video,
từ vựng và câu hỏi.

| Đối tượng        | Thông tin lưu                                                    | Thuộc về              |
|------------------|------------------------------------------------------------------|-----------------------|
| Người dùng       | Họ tên, tên đăng nhập, vai trò, cờ "phải đổi mật khẩu", ngày tạo | —                     |
| Khoá học         | Tên, mô tả, thứ tự                                               | —                     |
| Gán khoá         | Học viên, khoá học, ngày gán                                     | Người dùng + Khoá học |
| Bài học          | Tên, mô tả ngắn, thứ tự                                          | Khoá học              |
| Video            | Loại (bài giảng hoặc tình huống), tiêu đề, file, thứ tự          | Bài học               |
| Từ vựng          | Hán tự, pinyin, nghĩa tiếng Việt, thứ tự                         | Bài học               |
| Câu hỏi          | Nội dung, 2–4 đáp án, đáp án đúng (lưu riêng), thứ tự            | Bài học               |
| Lần làm kiểm tra | Học viên, bài, số câu đúng, tổng số câu, thời điểm               | Người dùng + Bài học  |
| Tiến độ          | Học viên, bài, ngày hoàn thành                                   | Người dùng + Bài học  |

## 7. Yêu cầu phi chức năng

| Nhóm     | Yêu cầu                                                                                                                                                                                                                                                      |
|----------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thiết bị | Chạy trên Chrome (Android 9 trở lên) và Safari (iOS 16 trở lên); cài được ra màn hình chính; giao diện tối ưu cho màn hình dọc 360–430 px, vẫn dùng được trên máy tính                                                                                       |
| Dễ dùng  | Toàn bộ tiếng Việt; chữ tối thiểu 16 px; nút cao tối thiểu 44 px; tối đa 3 lần chạm từ màn hình chính tới video                                                                                                                                              |
| Mạng     | Video nén 720p, khoảng 20–40 MB cho 5–10 phút để xem mượt trên 4G; giao diện lưu sẵn trên máy để mở nhanh                                                                                                                                                    |
| Bảo mật  | Kết nối https; mật khẩu mã hoá phía máy chủ; phân quyền theo dòng dữ liệu; khoá quản trị máy chủ không nằm trong app                                                                                                                                         |
| Phát âm  | Dùng giọng đọc tiếng Trung có sẵn trên điện thoại; máy không có giọng thì báo cho học viên                                                                                                                                                                   |
| Chi phí  | Bắt đầu bằng gói miễn phí Supabase (1 GB lưu trữ, 5 GB băng thông/tháng, tạm dừng sau 1 tuần không dùng); chạy thật dùng gói Pro từ 25 USD/tháng (100 GB lưu trữ, 250 GB băng thông). Theo [bảng giá Supabase](https://supabase.com/pricing), tháng 12/2026. |
| Giới hạn | Web app không chặn được việc quay màn hình; chỉ hạn chế bằng link tạm và ẩn nút tải về                                                                                                                                                                       |

## 8. Danh sách màn hình

App có 18 màn hình: 11 cho học viên và 7 cho quản trị. Mã màn hình trùng
với mã trên [wireframe
ShuoBa](https://claude.ai/artifact/KXsWLX3skSW753sAArhBZA).

| Mã  | Màn hình                                   | Chức năng              |
|-----|--------------------------------------------|------------------------|
| S01 | Đăng nhập                                  | HV-01                  |
| S02 | Đổi mật khẩu lần đầu                       | HV-02                  |
| S03 | Khoá học của tôi                           | HV-04                  |
| S04 | Chi tiết khoá học                          | HV-05                  |
| S05 | Bài học – Video bài giảng                  | HV-06, HV-10           |
| S06 | Bài học – Video tình huống                 | HV-07                  |
| S07 | Bài học – Từ vựng                          | HV-08                  |
| S08 | Bài học – Kiểm tra                         | HV-09                  |
| S09 | Kết quả kiểm tra                           | HV-09, HV-10           |
| S10 | Tài khoản                                  | HV-03                  |
| S11 | Hướng dẫn cài app                          | HV-11                  |
| A01 | Quản lý khoá học                           | QT-01                  |
| A02 | Chi tiết khoá (danh sách bài)              | QT-01, QT-02           |
| A03 | Chi tiết bài học (video, từ vựng, câu hỏi) | QT-02 đến QT-05, QT-11 |
| A04 | Soạn câu hỏi                               | QT-05                  |
| A05 | Danh sách học viên                         | QT-10                  |
| A06 | Tạo tài khoản và thông tin đăng nhập       | QT-06, QT-07           |
| A07 | Chi tiết học viên                          | QT-07 đến QT-10        |

## 9. Các quyết định đã chốt

Bảy câu hỏi mở đã được anh Dũng chốt ngày 15/12/2026; các quy tắc ở mục
5 đã cập nhật theo.

| \#  | Câu hỏi                                 | Quyết định                                                                      | Quy tắc |
|-----|-----------------------------------------|---------------------------------------------------------------------------------|---------|
| 1   | Có bắt học theo thứ tự bài không?       | Có: hoàn thành bài trước mới mở bài sau                                         | BR-14   |
| 2   | Ngưỡng tính "đã học" sau kiểm tra       | 80% số câu đúng                                                                 | BR-11   |
| 3   | Khoá học có thời hạn không?             | Không có thời hạn                                                               | BR-06   |
| 4   | Một tài khoản đăng nhập nhiều thiết bị? | Được phép                                                                       | BR-02   |
| 5   | Có phân quyền giáo viên không?          | Không, chỉ một vai trò quản trị                                                 | BR-01   |
| 6   | Số giờ video năm đầu                    | Chưa ước được; bắt đầu gói miễn phí, xem lại dung lượng sau 1–2 tháng chạy thật | —       |
| 7   | Tên miền                                | Dùng tên miền miễn phí của Netlify trước                                        | —       |
