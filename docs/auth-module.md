# Tài liệu Module Auth & Sơ đồ luồng xác thực OAuth2 (Google / Facebook)

Tài liệu mô tả kiến trúc tổng thể module xác thực (**Auth Core + OAuth2 Social Login + Quản lý hồ sơ & phân quyền**) của dự án **Goodminton — Badminton Shop**, phục vụ đối chiếu kỹ thuật và đưa vào báo cáo nhóm.

---

## 1. Tổng quan Module Auth

Module Auth đảm nhiệm toàn bộ vòng đời định danh, xác thực và phân quyền giữa **ReactJS Frontend** và **Laravel REST API Backend** theo mô hình **stateless token-based authentication (Laravel Sanctum)**:

- **Auth Core (Tài khoản thường):** Đăng ký tài khoản (`POST /api/register`), đăng nhập bằng `username` hoặc `email` (`POST /api/login`), lấy/cập nhật hồ sơ (`GET/PUT /api/me`), đổi hoặc thiết lập mật khẩu (`PUT /api/me/password`), quên mật khẩu qua OTP 6 chữ số (`POST /api/forgot-password`, `POST /api/reset-password`) và đăng xuất thu hồi token (`POST /api/logout`).
- **Social Login (OAuth2):** Đăng nhập/đăng ký nhanh qua **Google** và **Facebook** bằng thư viện `laravel/socialite` ở chế độ `stateless()`, kết hợp `state` chống CSRF và cơ chế **one-time exchange code (TTL 60 giây)** trước khi cấp Sanctum Bearer Token cho Frontend.
- **Phân quyền & Bảo vệ route:**
  - Backend: Middleware `auth:sanctum` cho nhóm endpoint khách hàng và `CheckAdminMiddleware` (alias `admin`) kiểm tra tài khoản hợp lệ, chưa bị khóa (`status !== 'locked'`) và có `role === 'admin'`.
  - Frontend: Route guard tại [App.jsx](file:///d:/Hoc/CNM-Badminton/FE/src/App.jsx) bảo vệ các trang `cart`, `checkout`, `orders`, `order-detail`, `profile`, `notifications` và khu vực `#/admin/*`.

---

## 2. Sơ đồ luồng xác thực OAuth2 (Google / Facebook)

### 2.1. Sơ đồ tuần tự (Sequence Diagram) toàn luồng đăng nhập OAuth2

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant FE as Frontend ReactJS<br/>(LoginPage / RegisterPage / App)
    participant BE as Backend Laravel API<br/>(SocialAuthController)
    participant Cache as Cache (CSRF State /<br/>One-time Code)
    participant OAuth as OAuth2 Provider<br/>(Google / Facebook)
    participant DB as CSDL<br/>(users / tokens)

    User->>FE: Nhấn nút Google hoặc Facebook
    FE->>BE: GET /api/auth/{provider}/redirect?intent=login|register
    BE->>BE: Kiểm tra provider hợp lệ & Client ID/Secret

    alt Thiếu cấu hình hoặc provider không hỗ trợ
        BE-->>FE: 302 Redirect -> /#/{intent}?social_error=...&provider={provider}
        FE-->>User: Hiển thị thông báo lỗi tiếng Việt
    else Cấu hình hợp lệ
        BE->>Cache: Lưu social_auth_state:{provider}:{state} (TTL 10 phút)
        BE-->>OAuth: 302 Redirect tới trang ủy quyền OAuth2 (+ state, scope/prompt)
        User->>OAuth: Chọn tài khoản & đồng ý cấp quyền
        OAuth-->>BE: GET /api/auth/{provider}/callback?state=...&code=...

        BE->>Cache: Cache::pull(state) để lấy & xóa state dùng 1 lần
        alt Người dùng hủy hoặc state không hợp lệ
            BE-->>FE: 302 Redirect -> /#/{intent}?social_error=cancelled|invalid_state
            FE-->>User: Hiển thị thông báo tương ứng
        else State hợp lệ
            BE->>OAuth: Socialite::driver(provider)->stateless()->user()
            OAuth-->>BE: Trả về SocialUser (id, name, email có thể null với FB)
            BE->>DB: Tìm hoặc đồng bộ User theo (provider, provider_id)

            alt Tài khoản bị khóa hoặc trùng email phương thức khác
                BE-->>FE: 302 Redirect -> /#/login?social_error=account_locked|email_exists_*
                FE-->>User: Từ chối gộp tài khoản / thông báo bị khóa
            else Đồng bộ user thành công
                BE->>Cache: Lưu social_auth_code:{code64} -> user_id (TTL 60 giây)
                BE-->>FE: 302 Redirect -> /#/auth/callback?code={code64}
                FE->>BE: POST /api/auth/social/exchange { code } (exchangeSocialCodeOnce)
                BE->>Cache: Cache::pull(code64) (chỉ đổi được 1 lần)
                BE->>DB: Tạo Sanctum PersonalAccessToken ('auth_token')
                BE-->>FE: 200 JSON { token_type: Bearer, token, user }
                FE->>FE: Lưu token vào localStorage & điều hướng về #/home hoặc #/admin
            end
        end
    end
```

### 2.2. Sơ đồ xử lý đồng bộ User vào DB tại Callback

```mermaid
flowchart TD
    A["Nhận SocialUser (provider, provider_id, name, email)"] --> B{"provider_id rỗng?"}
    B -- Có --> E1["Redirect lỗi: oauth_failed"]
    B -- Không --> C{"Tìm user theo<br/>(provider, provider_id)?"}

    C -- Đã tồn tại --> D{"user.status === 'locked'?"}
    D -- Có --> E2["Redirect lỗi: account_locked"]
    D -- Không --> F["Cập nhật last_login_at;<br/>nếu user.email đang null và có email mới chưa trùng -> bổ sung email"]
    F --> K["Tạo exchangeCode 64 ký tự (TTL 60s)"]

    C -- Chưa tồn tại --> G{"Provider có trả về email?"}
    G -- Có --> H{"Email (lowercase) đã tồn tại<br/>trong bảng users?"}
    H -- Có --> E3["Không tự gộp tài khoản!<br/>Redirect lỗi: email_exists_password /<br/>email_exists_google / email_exists_facebook"]
    H -- Không --> I["Sinh username duy nhất (generateUniqueUsername)<br/>& tạo user mới (role='customer', password=null)"]
    G -- Không (vd: Facebook không cấp email) --> I2["Tạo user mới với email=null,<br/>password=null, provider, provider_id"]
    I --> K
    I2 --> K

    K --> L["Redirect FE: /#/auth/callback?code=..."]
```

---

## 3. Kiến trúc Module Auth (Backend & Frontend)

### 3.1. Thành phần Backend (`BE/`)

| Thành phần | Đường dẫn | Vai trò chính |
| --- | --- | --- |
| Auth Core Controller | [AuthController.php](file:///d:/Hoc/CNM-Badminton/BE/app/Http/Controllers/Api/AuthController.php) | Xử lý `register`, `login`, `me`, `updateMe`, `updatePassword`, `forgotPassword`, `resetPassword`, `logout` |
| Social OAuth Controller | [SocialAuthController.php](file:///d:/Hoc/CNM-Badminton/BE/app/Http/Controllers/Api/SocialAuthController.php) | Xử lý `redirect`, `callback`, `exchange` cho `google` và `facebook`, chống CSRF `state`, chống trùng email khác phương thức |
| Admin Middleware | [CheckAdminMiddleware.php](file:///d:/Hoc/CNM-Badminton/BE/app/Http/Middleware/CheckAdminMiddleware.php) | Chặn request chưa xác thực (`401`), tài khoản `locked` (`403`) hoặc `role !== 'admin'` (`403`) |
| Form Requests | [BE/app/Http/Requests/Auth](file:///d:/Hoc/CNM-Badminton/BE/app/Http/Requests/Auth) | Chuẩn hóa dữ liệu đầu vào (trim/lowercase) và validate thông báo lỗi tiếng Việt |
| User Model | [User.php](file:///d:/Hoc/CNM-Badminton/BE/app/Models/User.php) | Khai báo `HasApiTokens`, cast `password => 'hashed'`, trả về `toAuthPayload()` kèm `provider` và `has_password` |
| Cấu hình OAuth2 | [services.php](file:///d:/Hoc/CNM-Badminton/BE/config/services.php) | Ánh xạ `GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI` và `FACEBOOK_CLIENT_ID/SECRET/REDIRECT_URI` |
| Feature Tests | [SocialAuthTest.php](file:///d:/Hoc/CNM-Badminton/BE/tests/Feature/SocialAuthTest.php) | 13 test case mock Socialite kiểm chứng redirect, tạo/đồng bộ user, user Facebook không email, chống gộp nhầm tài khoản, rate limit |

### 3.2. Danh sách API Endpoint thuộc Module Auth

| Method & URI | Middleware / Throttle | Chức năng |
| --- | --- | --- |
| `POST /api/register` | `throttle:15,1` | Đăng ký khách hàng mới (`role = customer`), trả về Sanctum Bearer token |
| `POST /api/login` | `throttle:15,1` | Đăng nhập bằng `username` hoặc `email` + `password`, chặn tài khoản `locked` |
| `POST /api/forgot-password` | `throttle:10,1` | Sinh OTP 6 chữ số (lưu `Hash::make` vào `password_reset_tokens`, hiệu lực 15 phút) |
| `POST /api/reset-password` | `throttle:10,1` | Kiểm tra OTP, đổi mật khẩu trong DB transaction và thu hồi toàn bộ token cũ |
| `GET /api/auth/{provider}/redirect` | Public | Tạo `state` 40 ký tự lưu Cache (10 phút) và chuyển hướng sang Google/Facebook |
| `GET /api/auth/{provider}/callback` | Public | Xác thực `state`, lấy profile qua Socialite, đồng bộ DB, redirect FE kèm mã đổi 1 lần |
| `POST /api/auth/social/exchange` | `throttle:15,1` | Đổi `code` 64 ký tự (1 lần, TTL 60 giây) lấy Sanctum Bearer token & `user` |
| `GET /api/me` | `auth:sanctum` | Lấy thông tin người dùng hiện tại (`user->toAuthPayload()`) |
| `PUT /api/me` | `auth:sanctum` | Cập nhật `name`, `phone`, `email`, `dob`, `gender` (`email` nullable với tài khoản social) |
| `PUT /api/me/password` | `auth:sanctum` | Đổi mật khẩu (bắt buộc `current_password` nếu đã có) hoặc **thiết lập mật khẩu lần đầu** cho user social |
| `POST /api/logout` | `auth:sanctum` | Thu hồi `currentAccessToken()` |

### 3.3. Thiết kế cơ sở dữ liệu liên quan

1. **Bảng `users`** ([tạo bảng](file:///d:/Hoc/CNM-Badminton/BE/database/migrations/0001_01_01_000000_create_users_table.php), [bổ sung profile & social](file:///d:/Hoc/CNM-Badminton/BE/database/migrations/2026_12_27_143000_add_profile_fields_to_users_table.php), [unique provider index](file:///d:/Hoc/CNM-Badminton/BE/database/migrations/2026_12_28_100221_add_provider_index_to_users_table.php), [email nullable](file:///d:/Hoc/CNM-Badminton/BE/database/migrations/2026_12_29_153500_make_email_nullable_on_users_table.php)):
   - Định danh thường: `username` (`varchar(50)`, unique), `email` (`nullable`, unique), `password` (`nullable`, hash bcrypt).
   - Định danh OAuth2: `provider` (`'google'` | `'facebook'` | `null`), `provider_id` (`nullable`), kèm ràng buộc duy nhất `users_provider_provider_id_unique (provider, provider_id)`.
   - Hồ sơ & phân quyền: `name`, `phone`, `dob`, `gender`, `role` (`customer` | `admin`), `status` (`active` | `locked`), `last_login_at`.
2. **Bảng `password_reset_tokens`:** Lưu `email` (khóa chính), `token` (OTP 6 số đã băm) và `created_at` (kiểm tra hết hạn sau 15 phút).
3. **Bảng `personal_access_tokens`:** Lưu Bearer token của Laravel Sanctum, cho phép thu hồi khi đăng xuất, đổi lại mật khẩu qua OTP hoặc khi Admin khóa tài khoản.

### 3.4. Thành phần Frontend (`FE/`)

| Thành phần | Đường dẫn | Chức năng & Hành vi |
| --- | --- | --- |
| Axios Client & Token | [axios.js](file:///d:/Hoc/CNM-Badminton/FE/src/api/axios.js) | Lưu `goodminton_token` vào `localStorage` (*Ghi nhớ đăng nhập*) hoặc `sessionStorage`; tự gắn header `Authorization: Bearer ...`; bắt `401` (trừ `/login`, `/register`, `/auth/social/exchange`) để phát sự kiện `auth:unauthorized` |
| Auth API Helper | [authApi.js](file:///d:/Hoc/CNM-Badminton/FE/src/api/authApi.js) | Gom nhóm các hàm gọi API auth, dựng URL chuyển hướng OAuth2 (`getSocialAuthRedirectUrl`) và ánh xạ 11 mã lỗi `social_error` sang tiếng Việt (`getSocialErrorMessage`) |
| Trang Đăng nhập & Quên mật khẩu | [LoginPage.jsx](file:///d:/Hoc/CNM-Badminton/FE/src/pages/auth/LoginPage/LoginPage.jsx) | Route `#/login` và `#/forgot-password`; hỗ trợ form đăng nhập, ẩn/hiện mật khẩu, nhớ đăng nhập, nút Google/Facebook, và luồng 2 bước Quên mật khẩu (gửi OTP → xác nhận OTP + mật khẩu mới) |
| Trang Đăng ký | [RegisterPage.jsx](file:///d:/Hoc/CNM-Badminton/FE/src/pages/auth/RegisterPage/RegisterPage.jsx) | Route `#/register`; kiểm tra tối thiểu 8 ký tự, khớp mật khẩu xác nhận, gọi `POST /api/register`, kèm nút đăng ký nhanh Google/Facebook |
| Trang Hồ sơ cá nhân | [ProfilePage.jsx](file:///d:/Hoc/CNM-Badminton/FE/src/pages/customer/ProfilePage/ProfilePage.jsx) | Routes `#/profile`, `#/profile/addresses`, `#/profile/password`; cho phép sửa hồ sơ (không bắt buộc email nếu là user social chưa có email), CRUD sổ địa chỉ, và tự động chuyển giao diện tab mật khẩu sang **Thiết lập mật khẩu đăng nhập** khi `provider != null` và `has_password === false` |
| Router & Guards | [App.jsx](file:///d:/Hoc/CNM-Badminton/FE/src/App.jsx) | Xử lý `#/auth/callback?code=...` bằng `exchangeSocialCodeOnce()` để tránh React `StrictMode` gọi trùng `POST /api/auth/social/exchange` khiến mã 1 lần bị vô hiệu; chặn truy cập trái phép các trang customer cần đăng nhập và `#/admin/*` |

---

## 4. Cơ chế bảo mật & xử lý lỗi nổi bật

1. **Chống rò rỉ token qua URL lịch sử trình duyệt:** Backend **không** gắn trực tiếp Sanctum token lên query URL redirect. Thay vào đó, callback chỉ trả mã đổi một lần (`exchangeCode`, 64 ký tự, TTL 60 giây) và xóa ngay khi đọc (`Cache::pull`).
2. **Chống gộp tài khoản trái phép (Account Takeover prevention):** Khi tài khoản Google/Facebook mới có email trùng với tài khoản đã đăng ký bằng mật khẩu hoặc provider khác, hệ thống từ chối gộp tự động và trả về mã lỗi cụ thể (`email_exists_password`, `email_exists_google`, `email_exists_facebook`) để người dùng đăng nhập đúng phương thức đã tạo.
3. **Hỗ trợ người dùng Facebook không chia sẻ email:** Cột `users.email` được phép `NULL`, `generateUniqueUsername()` tự sinh `username` từ tên hiển thị hoặc `provider_providerId`, và `ProfilePage` / `UpdateProfileRequest` cho phép người dùng social cập nhật bổ sung email hoặc thiết lập mật khẩu sau.
4. **Giới hạn tần suất (Rate Limiting):** Áp dụng `throttle:15,1` cho `/register`, `/login`, `/auth/social/exchange` và `throttle:10,1` cho `/forgot-password`, `/reset-password` để hạn chế brute-force.

---

## 5. Ma trận mã lỗi OAuth2 (`social_error`)

| Mã lỗi | Nguyên nhân | Cách hệ thống xử lý trên FE |
| --- | --- | --- |
| `cancelled` | Người dùng nhấn Hủy trên Google/Facebook (`error` / `error_reason`) | Hiển thị thông báo hủy nhẹ (`info`) trên `#/login` hoặc `#/register` |
| `invalid_state` | Thiếu `state`, hết hạn > 10 phút hoặc bị gọi lặp | Thông báo phiên xác thực hết hạn, yêu cầu thử lại |
| `provider_not_configured` | `BE/.env` chưa cấu hình `CLIENT_ID` / `CLIENT_SECRET` | Thông báo provider chưa được cấu hình trên máy chủ |
| `unsupported_provider` | Provider không nằm trong `['google', 'facebook']` | Thông báo phương thức chưa được hỗ trợ |
| `oauth_failed` | Lỗi giao tiếp với provider hoặc thiếu `provider_id` | Ghi log cảnh báo phía BE (`Log::warning`), báo lỗi xác thực trên FE |
| `account_locked` | Tài khoản có `status === 'locked'` | Chặn đăng nhập và thông báo tài khoản bị tạm khóa |
| `email_exists_password` / `_google` / `_facebook` / `_other` | Email trùng với tài khoản thuộc phương thức khác | Chặn gộp tài khoản, hướng dẫn đăng nhập đúng phương thức |
