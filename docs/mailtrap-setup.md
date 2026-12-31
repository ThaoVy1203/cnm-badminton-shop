# Hướng dẫn cấu hình Mailtrap & Kiểm thử Email / Thông báo

## 1. Biến môi trường (`BE/.env`)

Copy `BE/.env.example` thành `BE/.env` (tuyệt đối **không** commit `BE/.env` hoặc mật khẩu thật), sau đó điền thông tin từ **Mailtrap → Email Testing → Inboxes → SMTP Settings**:

```dotenv
MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=<your_mailtrap_username>
MAIL_PASSWORD=<your_mailtrap_password>
MAIL_TIMEOUT=10
MAIL_FROM_ADDRESS="no-reply@goodminton.vn"
MAIL_FROM_NAME="Goodminton Store"
FRONTEND_URL=http://localhost:5173
```

Sau khi sửa `BE/.env`, xóa cache cấu hình:

```bash
docker compose exec backend php artisan config:clear
```

> Khi `MAIL_MAILER=log` hoặc thiếu `MAIL_USERNAME`/`MAIL_PASSWORD` (hoặc giữ giá trị mẫu `your_...`), `MailService` sẽ tự fallback an toàn sang mailer `log` và ghi log tại `BE/storage/logs/laravel.log`, không làm lỗi API chính.

## 2. Bắn email test về Mailtrap Sandbox (phục vụ chụp ảnh báo cáo)

Gửi cả 4 mẫu HTML cùng lúc:

```bash
docker compose exec backend php artisan mail:test test@goodminton.vn --type=all
```

> Lệnh `--type=all` tự động nghỉ 3 giây giữa các email để tránh giới hạn tốc độ (550 Too many emails per second) của gói Mailtrap Sandbox miễn phí.

Hoặc gửi từng loại:

```bash
docker compose exec backend php artisan mail:test test@goodminton.vn --type=verify
docker compose exec backend php artisan mail:test test@goodminton.vn --type=order
docker compose exec backend php artisan mail:test test@goodminton.vn --type=status
docker compose exec backend php artisan mail:test test@goodminton.vn --type=reset
```

Hoặc test qua API (cURL):

```bash
# Quên mật khẩu (gửi OTP + link reset về Mailtrap)
curl -X POST http://localhost:8000/api/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"minhtuan@gmail.com"}'

# Xác nhận email bằng token từ mail
curl -X POST http://localhost:8000/api/verify-email \
  -H "Content-Type: application/json" \
  -d '{"token":"<token_tu_email>"}'
```

## 3. Checklist kiểm thử

### Backend / Mailtrap Sandbox
- [ ] Email **Xác nhận đăng ký tài khoản**: có tên người nhận, nút bấm & link `#/verify-email?token=...`, hạn 24 giờ.
- [ ] Email **Đặt hàng thành công**: có mã đơn `#GM-...`, bảng sản phẩm, tạm tính/phí ship/giảm giá/tổng tiền, địa chỉ giao hàng.
- [ ] Email **Đổi trạng thái đơn hàng**: hiển thị trạng thái cũ → mới, mã đơn, mã vận đơn (nếu có), ghi chú.
- [ ] Email **Quên mật khẩu**: có mã OTP 6 chữ số, nút `#/reset-password?email=...&otp=...`, hạn 15 phút.
- [ ] Thiếu cấu hình SMTP không làm API đăng ký / đặt hàng bị lỗi 500 (kiểm tra log fallback).

### Frontend
- [ ] Toast/Alert hiển thị đúng màu và icon cho `success`, `error`, `warning`, `info`, có nút đóng.
- [ ] Trang `#/verify-email?token=...`: hiển thị trạng thái loading → thành công / lỗi hết hạn, có nút về Đăng nhập.
- [ ] Trang `#/reset-password?email=...&otp=...`: validate OTP 6 số, mật khẩu ≥ 8 ký tự, xác nhận mật khẩu khớp; xử lý lỗi token/OTP hết hạn và điều hướng về Đăng nhập / Quên mật khẩu.
