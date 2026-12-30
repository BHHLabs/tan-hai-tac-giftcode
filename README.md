# Tân Hải Tặc Đại Chiến · Giftcode

Trang tĩnh GitHub Pages. `index.html` là giao diện, `style.css` là kiểu dáng, `app.js` xử lý hiển thị và sao chép, `giftcodes.json` chứa mã. `clock.js` hiển thị giờ Việt Nam; `theme.js` quản lý chế độ sáng/tối dùng chung cho cả bốn trang (mặc định sáng, nhớ lựa chọn trên trình duyệt).

## Cập nhật mã

Thêm một đối tượng vào mảng JSON, giữ đúng chữ hoa/thường. `expiresAt` là thời điểm bắt đầu hết hạn, gồm múi giờ `+07:00`. Ví dụ muốn còn hạn đến hết 02/01/2027 thì dùng `2027-01-03T00:00:00+07:00`. Nếu chưa rõ hạn thì dùng `null`. Không trùng `code`.

Trang lọc mã hết hạn mỗi giây và khi tải lại. Mã chưa rõ hạn vẫn được liệt kê riêng với nhãn tương ứng. Trang không xác nhận mã có còn lượt dùng trong game hay không.

Chạy thử: `python -m http.server 8000`, mở `http://localhost:8000/`.

## Meta tướng

`meta/index.html`, `meta.js` và `meta.json` là trang xếp hạng chọn lọc, có nguồn/ngày rà soát và bộ lọc PvP/PvE. Không sử dụng như dữ liệu chính thức từ game.

URL chính: `/`, `/meta/`, `/huong-dan/`, `/tai-game/`. Các tệp .html ở gốc chỉ chuyển hướng link cũ, không còn chứa giao diện trùng lặp. Avatar từ ảnh thu nhỏ Guragon và có fallback khi ảnh không tải được.

Hồ sơ meta gồm 28 tướng, 4 kỹ năng được tóm tắt từ hồ sơ 10 sao/cấp 250 mỗi tướng; bộ lọc đầu tư theo tier của chế độ được chọn. Bấm chân dung để mở hộp thoại, có đường dẫn tới nguồn của từng tướng.

## PWA và thông báo

Manifest + service worker cho phép cài trang vào màn hình chính. Danh sách mã tải TXT; dữ liệu JSON chỉ đọc qua mạng, không lưu bản mã hết hạn offline. Kiểm tra mã mới mỗi 60 giây khi trang/app mở, theo quyền thông báo của trình duyệt. Không phải Web Push khi đã đóng hẳn. Mỗi trình duyệt tự lưu lựa chọn và mã đã thấy.

## Mã mới và thông báo

Nhãn NEW hiện 48 giờ từ mốc `addedAt` (ISO UTC có mili giây, ví dụ `2026-12-30T21:13:01.000Z`). Worker quản trị tự ghi mốc lần đầu xuất bản, giữ nguyên khi chỉ sửa quà hoặc hạn. Khi thêm mã trực tiếp vào giftcodes.json qua GitHub, thêm `addedAt` theo thời điểm công bố thực tế; mã cũ thiếu mốc không tự bị coi là mới. Dọn mã hết hạn giữ nguyên các trường của mã còn lại. Nội dung thông báo cập nhật theo tên mã mới, không cần sửa mẫu mỗi lần. Thông báo hoạt động khi app/web đang mở và người dùng bật; không phải Web Push đóng app.

Kiểm: `node --test tests/new-code.test.mjs` (dữ liệu giả, không gửi thông báo thật hay ghi GitHub).
