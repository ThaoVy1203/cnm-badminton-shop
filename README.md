# Badminton Shop (Cửa hàng cầu lông)

Khung dự án chuẩn cho team **8 thành viên** phát triển website bán đồ cầu lông.

## Tech Stack & Kiến trúc Docker

Toàn bộ môi trường chạy bằng **Docker Compose** (không dùng Sail), thành viên không cần cài PHP, Composer hay Node.js trên máy cá nhân:

| Service | Container | Công nghệ | Cổng Host → Container | Ghi chú |
| --- | --- | --- | --- | --- |
| `postgres` | `badminton_postgres` | PostgreSQL 16 Alpine | `5433 → 5432` | Có volume lưu dữ liệu & `healthcheck` (`pg_isready`), cổng `5433` dùng cho DBeaver |
| `backend` | `badminton_backend` | PHP 8.4-cli + Laravel API + Sanctum + Composer | `8000 → 8000` | Mount `./BE:/var/www/html`, chờ `postgres` healthy |
| `frontend` | `badminton_frontend` | Node 22 Alpine + ReactJS + Vite + Axios | `5173 → 5173` | Mount `./FE:/app` + giữ volume `/app/node_modules` |

---

## Yêu cầu trên máy cá nhân

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (đang chạy)
- [DBeaver](https://dbeaver.io/) (khuyến nghị để xem và kiểm tra PostgreSQL)

> Không cần cài PHP, Composer hay Node.js trên máy.

---

## Hướng dẫn cài đặt lần đầu (dành cho 7 thành viên pull về)

### Bước 1: Clone repo và tạo nhánh làm việc

```bash
git clone https://github.com/ThaoVy1203/cnm-badminton-shop.git
cd cnm-badminton-shop
```

### Bước 2: Copy các file `.env.example` thành `.env`

**Trên Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
Copy-Item BE/.env.example BE/.env
Copy-Item FE/.env.example FE/.env
```

**Trên macOS / Linux / Git Bash:**
```bash
cp .env.example .env
cp BE/.env.example BE/.env
cp FE/.env.example FE/.env
```

> Lưu ý: Kiểm tra `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` trong `BE/.env` phải khớp với `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` trong `.env` gốc (mặc định đã khớp sẵn).

### Bước 3: Build và khởi chạy 3 container

```bash
docker compose up -d --build
```

Kiểm tra trạng thái container:
```bash
docker compose ps
```

Đảm bảo `badminton_postgres` ở trạng thái `healthy`, và `badminton_backend`, `badminton_frontend` đều `Up`.

### Bước 4: Cài thư viện PHP, sinh `APP_KEY` và chạy migration + seed

```bash
docker compose exec backend composer install
docker compose exec backend php artisan key:generate
docker compose exec backend php artisan migrate --seed
```

> Khi mới pull code có thêm thư viện JS ở `FE/package.json`, chạy:
> ```bash
> docker compose exec frontend npm install
> docker compose restart frontend
> ```

### Bước 5: Kiểm tra hoạt động

- **Frontend:** [http://localhost:5173](http://localhost:5173) — hiển thị trạng thái kết nối FE → BE → PostgreSQL.
- **Backend Health API:** [http://localhost:8000/api/health](http://localhost:8000/api/health) — trả về JSON HTTP `200 OK` nếu kết nối PostgreSQL thành công.

---

## Kết nối PostgreSQL bằng DBeaver

Tạo connection mới chọn **PostgreSQL** với thông tin mặc định:

| Thông số | Giá trị |
| --- | --- |
| **Host** | `localhost` |
| **Port** | `5433` |
| **Database** | `badminton_shop` |
| **Username** | `badminton` |
| **Password** | `badminton_secret` |

Bấm **Test Connection** để xác nhận kết nối thành công.

---

## Các lệnh Docker thường dùng

```bash
# Khởi động dự án (không build lại)
docker compose up -d

# Xem logs realtime
docker compose logs -f
docker compose logs -f backend
docker compose logs -f frontend

# Dừng container (giữ nguyên dữ liệu DB)
docker compose down

# Tạo migration / model / controller mới
docker compose exec backend php artisan make:model Product -mc

# Chạy migration mới sau khi pull từ main
docker compose exec backend php artisan migrate

# Chạy test backend
docker compose exec backend php artisan test

# Vào shell của container backend
docker compose exec backend bash
```

---

## Quy ước làm việc nhóm (Git & Database)

### 1. Quy ước nhánh Git & Pull Request

- **Không code và push trực tiếp lên `main`** (trừ leader khi setup khung ban đầu hoặc hotfix khẩn cấp).
- Trước khi bắt đầu task mới, luôn cập nhật `main` rồi tách nhánh:
  ```bash
  git checkout main
  git pull origin main
  git checkout -b feat/ten-chuc-nang
  ```
- Quy tắc đặt tên nhánh:
  - Tính năng mới: `feat/<ten-ngan-gon>` (vd: `feat/auth-login`, `feat/product-list`)
  - Sửa lỗi: `fix/<ten-ngan-gon>` (vd: `fix/cors-header`)
  - Tài liệu / cấu hình: `docs/<ten-ngan-gon>`, `chore/<ten-ngan-gon>`
- Quy tắc commit message ngắn gọn, rõ nghĩa:
  - `feat: add user login API`
  - `fix: return 422 JSON on validation error`
  - `chore: update docker compose config`
- Khi hoàn thành, đẩy nhánh lên remote và tạo **Pull Request** vào `main` để ít nhất 1 thành viên review trước khi merge.
- Tuyệt đối không commit file `.env`, `BE/vendor/`, `FE/node_modules/`.

### 2. Quy tắc vàng về Database Migration

- **TUYỆT ĐỐI KHÔNG chỉnh sửa, đổi tên, hoặc xóa file migration đã đẩy lên `main`.**
  - Lý do: máy của các thành viên khác đã chạy migration đó rồi; sửa file cũ sẽ làm lệch schema DB và gây lỗi khi team `git pull`.
- Khi cần thêm cột, đổi kiểu dữ liệu, tạo index hoặc xóa cột ở bảng đã có: **luôn tạo một file migration mới**:
  ```bash
  docker compose exec backend php artisan make:migration add_phone_to_users_table
  ```
- Sau mỗi lần `git pull origin main`, luôn chạy:
  ```bash
  docker compose exec backend php artisan migrate
  ```
- Khi có conflict hoặc thay đổi lớn trên DB trong lúc dev local (chưa đẩy lên `main`), có thể kiểm tra bằng `php artisan migrate:status`.
