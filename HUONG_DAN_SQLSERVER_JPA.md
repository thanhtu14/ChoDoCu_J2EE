# Hướng dẫn kết nối SQL Server + JPA (Chợ Đồ Cũ)

## 1. Khởi động SQL Server
```bash
docker compose up -d                 # chạy ở thư mục gốc (có docker-compose.yml)
docker ps                            # thấy container chodocu-db là OK
```

## 2. Tạo database, bảng và dữ liệu mẫu
Schema **cố định** duy nhất: `backend/src/main/resources/db/ChoDoCu_SQLServer.sql` (tự tạo database `ChoDoCu` + toàn bộ bảng).
Backend không tạo/sửa bảng (`ddl-auto: validate`, không dùng Flyway/migration).
Dữ liệu mẫu: `backend/src/main/resources/db/ChoDoCu_Seed.sql`.

```bash
docker cp backend/src/main/resources/db/ChoDoCu_SQLServer.sql chodocu-db:/tmp/schema.sql
docker cp backend/src/main/resources/db/ChoDoCu_Seed.sql chodocu-db:/tmp/seed.sql

# -I bật QUOTED_IDENTIFIER (bắt buộc vì schema có filtered index); -f 65001 = UTF-8
docker exec -it chodocu-db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "ChoDoCuJ2EE@" -C -I -f 65001 -i /tmp/schema.sql
docker exec -it chodocu-db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "ChoDoCuJ2EE@" -C -f 65001 -i /tmp/seed.sql
```
Dùng SSMS / Azure Data Studio: kết nối `localhost,1435`, user `sa`, tick *Trust server certificate*, chạy lần lượt 2 file trên.

Seed mặc định **không** chạy nếu DB đã có dữ liệu. Muốn xóa sạch và nạp lại: sửa `DECLARE @XoaDuLieuCu bit = 1;` ở đầu file seed.

Tài khoản mẫu: `admin@chodocu.vn` / `Admin@123456` (Admin), `moderator@chodocu.vn` / `ChoDoCu@123` (Moderator),
các user `an.nguyen@example.com`, `binh.le@example.com`, `chau.pham@example.com`, `dung.hoang@example.com`,
`nhung.vo@example.com`, `huy.dang@example.com` / `ChoDoCu@123`; `khoa.ngo@example.com` là tài khoản bị khóa.

## 3. Cấu hình (`application-dev.yml`)
| Cấu hình | Lý do |
|---|---|
| `physical-strategy: PhysicalNamingStrategyStandardImpl` | Giữ nguyên tên `nguoiDung`, `idNguoiDung`, `baiDang`. Không có dòng này Spring đổi thành `nguoi_dung` → lỗi "Invalid object name". |
| `use_nationalized_character_data: true` | `String` → `NVARCHAR`, lưu được tiếng Việt có dấu. |
| `ddl-auto: validate` | Chỉ kiểm tra entity khớp bảng, không tự sửa DB. |
| `open-in-view: false` | Bắt buộc dùng `@Transactional` + DTO, tránh lỗi lazy ngầm. |
| `${DB_PASSWORD:...}` | Có thể ghi đè bằng biến môi trường, không commit mật khẩu thật. |

Không dùng Flyway: schema chỉ được tạo từ `ChoDoCu_SQLServer.sql`.

## 4. Chạy và thử
```bash
cd backend
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```
- Swagger: http://localhost:8080/swagger-ui.html
- Thử API: `GET http://localhost:8080/api/danh-muc` và `GET /api/danh-muc/1/con`
- Test repository: `./mvnw test`

## 5. Cách dùng JPA để truy vấn
**a) Derived query** (Spring tự sinh SQL từ tên method; `_Id` đi vào khóa chính của quan hệ):
```java
List<PhuongXa> ds = phuongXaRepository.findByThanhPho_IdOrderByTenPhuongXaAsc(1);
```
**b) @Query (JPQL)** cho truy vấn phức tạp – xem `BaiDangRepository.timKiem`, `HoiThoaiRepository.timGiuaHaiNguoi`.

**c) Phân trang + sắp xếp:**
```java
Pageable p = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "uuTien").and(Sort.by(Sort.Direction.DESC, "ngayDang")));
Page<BaiDang> trang = baiDangRepository.timKiem(TrangThaiBaiDang.DA_DUYET, "iphone", p);
```
**d) Tránh N+1 / LazyInitializationException:** quan hệ đều `LAZY`; khi cần dữ liệu liên quan hãy
dùng `@EntityGraph` (xem `findWithDetailById`) hoặc `join fetch`, và luôn trả về **DTO** (không trả entity ra controller).

**e) Ghi dữ liệu** (trong service có `@Transactional`):
```java
@Transactional
public Integer taoThanhPho(String ten) {
    ThanhPho tp = new ThanhPho();
    tp.setTenThanhPho(ten);
    return thanhPhoRepository.save(tp).getId();   // id do SQL Server IDENTITY sinh
}
```
Quan hệ: dùng `getReferenceById(id)` để gắn khóa ngoại mà không cần SELECT:
```java
baiDang.setNguoiDang(nguoiDungRepository.getReferenceById(idNguoiDung));
```

## 6. Lỗi thường gặp
| Lỗi | Cách xử lý |
|---|---|
| `Login failed for user 'sa'` / `Cannot open database "chodocu"` | Chưa tạo DB (bước 2) hoặc sai mật khẩu. Mật khẩu SA phải đủ mạnh. |
| `PKIX path building failed` | Giữ `trustServerCertificate=true` trong URL (đã có). |
| `Invalid object name 'nguoi_dung'` | Thiếu `physical-strategy` ở mục 3. |
| `Schema-validation: wrong column type/missing column` | Chạy lại script schema, hoặc đối chiếu cột báo lỗi với entity. |
| Port 1433 bị chiếm | Dừng SQL Server cài sẵn trên máy hoặc đổi `1434:1433` trong docker-compose và URL. |
| API trả 401/403 | `SecurityConfig` hiện đang mở hết cho dev; nếu xóa file này Spring Security sẽ khóa mọi endpoint. |
