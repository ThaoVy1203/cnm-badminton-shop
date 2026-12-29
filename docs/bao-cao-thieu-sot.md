# Báo cáo rà soát thiếu sót dự án Goodminton Shop

> Ngày rà soát: 28/12/2026  
> Nhánh tham chiếu: `feat/auth-social` (commit `428d1ac`) và `feat/get-apis` (commit `f07c18c`)

---

## 1. Phần Đăng nhập bằng Google & Facebook (`feat/auth-social`)

### Đã hoàn thiện
- Luồng OAuth 2.0 hoàn chỉnh bằng `laravel/socialite` (`redirect`, `callback`, `exchange` mã 1 lần TTL 60s, `state` lưu Cache chống CSRF).
- Dùng 2 cột `provider` + `provider_id` trên bảng `users` (có unique composite index mới).
- Chặn tài khoản `locked`, tự tạo `username` không trùng, **tuyệt đối không tự gộp tài khoản khi trùng email với phương thức đăng nhập khác**.
- Tích hợp FE trên `LoginPage`, `RegisterPage`, callback `#/auth/callback` (chống gọi trùng ở React StrictMode) và hiển thị đầy đủ thông báo lỗi tiếng Việt.
- Pass 13/13 PHPUnit tests (mock Socialite) và có hướng dẫn cấu hình Google/Meta trong `README.md`.

### Những điểm còn thiếu / cần xử lý thêm
- [ ] **Kiểm thử thực tế (end-to-end) với Google & Facebook thật trên trình duyệt:** xác nhận Redirect URI, quyền `email` từ Meta, hành vi hủy đăng nhập và chặn trùng email thực tế.
- [ ] **Cấu hình phát hành OAuth:**
  - Google Cloud Console: chuyển từ *Testing* → *Publish App (In production)* để mọi Gmail đều đăng nhập được.
  - Meta for Developers: thêm tài khoản Facebook của các thành viên vào *App roles → Testers* (khi dev `localhost`), hoặc cấu hình HTTPS + Privacy Policy + *Advanced Access* khi deploy production.
- [ ] **Xử lý tab "Đổi mật khẩu" cho tài khoản Social (`FE/src/pages/customer/ProfilePage/ProfilePage.jsx`):** user đăng nhập bằng Google/Facebook có `password = null`, cần kiểm tra `currentUser.provider` để ẩn ô "Mật khẩu hiện tại" hoặc chuyển sang luồng "Thiết lập mật khẩu".
- [ ] **Rate limiting (`throttle`):** bổ sung giới hạn tần suất request cho `POST /api/login` và `POST /api/auth/social/exchange`.
- [ ] **Merge Pull Request** cho nhánh `feat/auth-social` vào `main`.

---

## 2. Phần API cho toàn bộ chức năng Customer & Admin (`feat/get-apis`)

### Đã hoàn thiện
- Đủ **24 GET API** cho toàn bộ 17 bảng hiện có trong DB (Public Catalog, Customer Cart/Orders/Addresses, Admin Dashboard/Products/Categories/Warranties/Orders/Users/Payments).
- Đã nối hiển thị dữ liệu thật từ DB cho 9 trang Customer và 7 trang Admin, seed 2 sản phẩm vào giỏ của `minhtuan@gmail.com` chống trùng lặp.
- Pass 22/22 PHPUnit tests (161 assertions), Laravel Pint (85 files), `oxlint` (0 warnings, 0 errors), `vite build`.

### A. Thiếu sót nhỏ ngay trong phần READ (GET) & hiển thị
- [ ] **API kiểm tra mã giảm giá từ DB (`coupons`):** hiện mã `GOOD10` trong `FE/src/App.jsx` vẫn đang hardcode phía FE, chưa kiểm tra bảng `coupons` (`is_active`, `starts_at`, `expires_at`, `min_order_amount`, `usage_limit`, `used_count`).
- [ ] **Phân trang thật (`paginate()`):** các API danh sách (`GET /api/products`, `GET /api/admin/products`, `GET /api/admin/orders`, `GET /api/admin/users`, `GET /api/admin/payments`) hiện trả toàn bộ dữ liệu; thanh phân trang `[1, 2, 3]` ở `ProductManagePage` và `UserManagePage` mới là UI tĩnh.
- [ ] **GET API danh mục phụ cho form Admin:** cần thêm `GET /api/admin/brands`, `GET /api/admin/colors`, `GET /api/admin/sizes` khi làm form tạo/sửa sản phẩm & biến thể.
- [ ] **Hiển thị đầy đủ dữ liệu lồng nhau ở 2 trang Admin:**
  - `ProductManagePage` (màn hình Chi tiết): chưa hiển thị bảng từng biến thể `variants[]` (SKU, màu, size, tồn kho riêng) dù API đã trả về.
  - `OrderManagePage` (màn hình Chi tiết): chưa liệt kê hết mảng `items[]` khi đơn có từ 2 sản phẩm trở lên dù API đã trả về.
- [ ] **Lối tắt quay về Admin trên Header (`FE/src/components/customer/Header/Header.jsx`):** tài khoản `admin` khi bấm "Xem trang bán hàng" chưa có mục "Trang quản trị" trong menu tài khoản để quay lại `#/admin`.

### B. Thiếu toàn bộ nhóm WRITE API (`POST` / `PUT` / `PATCH` / `DELETE`)
*(Hiện các thao tác thêm/sửa/xóa/đặt hàng/hủy đơn trên FE mới chạy bằng state cục bộ, tải lại trang sẽ mất.)*

#### 1. Xác thực còn lại
- [ ] `POST /api/register` — Đăng ký tài khoản mới (`RegisterPage.jsx` đang mock).
- [ ] `POST /api/forgot-password` & `POST /api/reset-password` — Quên mật khẩu / gửi OTP / đặt lại mật khẩu.

#### 2. Customer Write APIs (`auth:sanctum`)
- [ ] **Hồ sơ cá nhân:** `PUT /api/me` (cập nhật họ tên, SĐT, email, ngày sinh, giới tính), `PUT /api/me/password` (đổi hoặc tạo mật khẩu).
- [ ] **Sổ địa chỉ:** `POST /api/addresses`, `PUT /api/addresses/{id}`, `DELETE /api/addresses/{id}`, `PATCH /api/addresses/{id}/default`.
- [ ] **Giỏ hàng:** `POST /api/cart/items` (thêm theo `product_variant_id`), `PATCH /api/cart/items/{id}` (cập nhật số lượng + kiểm tra tồn kho), `DELETE /api/cart/items/{id}`, `DELETE /api/cart`.
- [ ] **Mã giảm giá:** `POST /api/coupons/apply` (xác thực & tính số tiền giảm từ DB).
- [ ] **Đặt hàng & Hủy đơn:**
  - `POST /api/orders` (DB transaction: kiểm tra & trừ `stock_quantity`, tăng `sold_count` và `coupons.used_count`, tạo `orders`, `order_items`, `order_timelines`, `payments`, xóa giỏ hàng).
  - `POST /api/orders/{idOrCode}/cancel` (chỉ cho hủy khi `pending`, cập nhật timeline, hoàn tồn kho).
  - **Sửa nút "Mua ngay"** ở `ProductDetailPage.jsx` (hiện chuyển thẳng `#/checkout` mà không thêm sản phẩm đang chọn vào giỏ).
- [ ] **Thanh toán Stripe thật:** tạo Stripe Checkout Session / PaymentIntent ở Backend + xử lý Webhook xác nhận thanh toán thành công/thất bại.

#### 3. Admin Write APIs (`auth:sanctum` + `admin`)
- [ ] **Sản phẩm & Ảnh:** `POST /api/admin/products`, `PUT /api/admin/products/{id}`, `DELETE /api/admin/products/{id}`, CRUD biến thể SKU/tồn kho, **upload ảnh thật lên Laravel Storage** (`storage:link` / cloud).
- [ ] **Danh mục:** `POST /api/admin/categories`, `PUT /api/admin/categories/{id}`, `PATCH /api/admin/categories/{id}/visibility`, `DELETE /api/admin/categories/{id}` và CRUD `subcategories`.
- [ ] **Bảo hành:** `PUT /api/admin/warranties/{productId}` (cập nhật `warranty_months` và `warranty_note`).
- [ ] **Đơn hàng:** `PATCH /api/admin/orders/{idOrCode}/status` (cập nhật trạng thái + timeline + hoàn tồn kho nếu hủy), `PATCH /api/admin/orders/{idOrCode}/shipping` (đơn vị vận chuyển, mã vận đơn, ngày dự kiến), `PUT /api/admin/orders/{idOrCode}` (chỉnh sửa thông tin & ghi chú nội bộ).
- [ ] **Khách hàng:** `POST /api/admin/users`, `PUT /api/admin/users/{id}`, `PATCH /api/admin/users/{id}/status` (khóa/mở khóa tài khoản + tự động thu hồi Sanctum tokens khi khóa).
- [ ] **Thanh toán:** `PATCH /api/admin/payments/{id}` (xác nhận đã thu hộ COD / đối soát / hoàn tiền).

### C. 5 phân hệ chưa có cả Database (Migrations/Models) lẫn API (đang chạy Mock)
- [ ] **Đánh giá sản phẩm (`reviews`):** tạo bảng lưu đánh giá, trạng thái duyệt, phản hồi của shop; tính lại `products.rating_avg` & `review_count`; nối cho `HomePage`, `ProductDetailPage` và `ReviewManagePage`.
- [ ] **Thông báo khách hàng (`notifications`):** tạo bảng thông báo + tùy chọn nhận thông báo; tự phát sinh khi đơn hàng/thanh toán đổi trạng thái; nối cho `NotificationsPage` và chuông thông báo Admin.
- [ ] **Quản lý Email & Chiến dịch (`email_templates`, `email_campaigns`):** tạo bảng, cấu hình SMTP thật (thay `MAIL_MAILER=log`), dùng Laravel Mail & Queue gửi email xác nhận đơn, OTP, chiến dịch khuyến mãi (`EmailManagePage`).
- [ ] **Cài đặt cửa hàng (`settings`):** tạo bảng cấu hình tên shop, hotline, email, địa chỉ, ngưỡng freeship (`SettingsPage`) và dùng chung cho `Header`, `Footer`, `AboutPage`, `CartController`.
- [ ] **Trợ lý Chatbot AI:** xây dựng API backend AI tư vấn sản phẩm dựa trên dữ liệu thực trong DB và nối vào khung chat ở `CustomerLayout.jsx`.

### D. Bổ sung kiểm thử & hoàn thiện quy trình Git
- [ ] Tạo Pull Request cho nhánh `feat/get-apis` sau khi `feat/auth-social` được merge vào `main`.
- [ ] Viết thêm PHPUnit Feature Tests cho toàn bộ Write APIs khi triển khai ở các nhánh tiếp theo.
