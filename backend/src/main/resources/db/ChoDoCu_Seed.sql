/* ==========================================================
   ChoDoCu - DỮ LIỆU MẪU (seed) cho SQL Server
   Chạy SAU ChoDoCu_SQLServer.sql (schema cố định, script này không tạo/sửa bảng).

   - Đặt @XoaDuLieuCu = 1 để XÓA TOÀN BỘ dữ liệu hiện có rồi nạp lại từ đầu.
     Mặc định 0: nếu DB đã có dữ liệu, script dừng và không thay đổi gì.
   - Toàn bộ chạy trong 1 transaction: lỗi ở đâu sẽ rollback hết.
   - Ngày giờ tính tương đối so với thời điểm chạy (SYSDATETIME()).

   Tài khoản đăng nhập (email / mật khẩu):
     admin@chodocu.vn       / Admin@123456   (Admin)
     moderator@chodocu.vn   / ChoDoCu@123    (Moderator)
     an.nguyen@example.com  / ChoDoCu@123    (User)  ... các user khác cùng mật khẩu
     ha.bui@gmail.com       : chỉ đăng nhập Google (không có mật khẩu)
     khoa.ngo@example.com   : tài khoản đã bị khóa (trangThai = 'Khoa')
   ========================================================== */

-- Bắt buộc cho bảng có filtered index (sqlcmd mặc định tắt QUOTED_IDENTIFIER; SSMS bật sẵn)
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE [ChoDoCu];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @XoaDuLieuCu bit = 0;
DECLARE @now datetime2 = SYSDATETIME();

IF @XoaDuLieuCu = 0 AND (EXISTS (SELECT 1 FROM [nguoiDung]) OR EXISTS (SELECT 1 FROM [vaiTro])
                         OR EXISTS (SELECT 1 FROM [danhMuc]) OR EXISTS (SELECT 1 FROM [baiDang]))
BEGIN
    RAISERROR(N'Database đã có dữ liệu. Đặt @XoaDuLieuCu = 1 nếu muốn xóa và nạp lại dữ liệu mẫu.', 16, 1);
    RETURN;
END;

BEGIN TRY
BEGIN TRANSACTION;

/* ---------- 0. Xóa dữ liệu cũ (con trước, cha sau) ---------- */
DELETE FROM [sanPham_thuocTinh];
DELETE FROM [hinhAnhBaiDang];
DELETE FROM [anhSanPham];
DELETE FROM [yeuThich];
DELETE FROM [baoCao];
DELETE FROM [tinNhan];
DELETE FROM [hoiThoai];
DELETE FROM [thanhToan];
DELETE FROM [muaDichVu];
DELETE FROM [thongBao];
DELETE FROM [lichSuTimKiem];
DELETE FROM [baiDang];
DELETE FROM [sanPham];
DELETE FROM [maXacThuc];
DELETE FROM [dangNhapNgoai];
DELETE FROM [thuocTinhNguoiDung];
DELETE FROM [nguoiDung_vaiTro];
DELETE FROM [nguoiDung];
DELETE FROM [quyenVaiTro];
DELETE FROM [vaiTro];
DELETE FROM [thuocTinhSanPham] WHERE [idThuocTinhCha] IS NOT NULL;
DELETE FROM [thuocTinhSanPham];
DELETE FROM [dongCuThe];
DELETE FROM [dongSanPham];
DELETE FROM [hang];
DELETE FROM [danhMuc] WHERE [idDanhMucCha] IS NOT NULL;
DELETE FROM [danhMuc];
DELETE FROM [phuongXa];
DELETE FROM [thanhPho];
DELETE FROM [dichVu];
DELETE FROM [phuongThucThanhToan];
DELETE FROM [banner];
ALTER SEQUENCE [dbo].[maTinSequence] RESTART WITH 0;

/* ---------- 1. Vai trò & phân quyền (vaiTro / quyenVaiTro) ---------- */
-- vaiTro
SET IDENTITY_INSERT [vaiTro] ON;
INSERT INTO [vaiTro] ([id], [name], [normalizedName], [concurrencyStamp]) VALUES
    (1, N'Admin', N'ADMIN', CONVERT(nvarchar(36), NEWID())),
    (2, N'Moderator', N'MODERATOR', CONVERT(nvarchar(36), NEWID())),
    (3, N'User', N'USER', CONVERT(nvarchar(36), NEWID()));
SET IDENTITY_INSERT [vaiTro] OFF;

-- quyenVaiTro
SET IDENTITY_INSERT [quyenVaiTro] ON;
INSERT INTO [quyenVaiTro] ([id], [roleId], [claimType], [claimValue]) VALUES
    (1, 1, N'permission', N'BaiDang.Tao'),
    (2, 1, N'permission', N'BaiDang.Duyet'),
    (3, 1, N'permission', N'BaiDang.XoaBatKy'),
    (4, 1, N'permission', N'DanhMuc.QuanLy'),
    (5, 1, N'permission', N'Banner.QuanLy'),
    (6, 1, N'permission', N'DichVu.QuanLy'),
    (7, 1, N'permission', N'BaoCao.XuLy'),
    (8, 1, N'permission', N'NguoiDung.Xem'),
    (9, 1, N'permission', N'NguoiDung.Khoa'),
    (10, 1, N'permission', N'PhanQuyen.QuanLy'),
    (11, 2, N'permission', N'BaiDang.Tao'),
    (12, 2, N'permission', N'BaiDang.Duyet'),
    (13, 2, N'permission', N'BaiDang.XoaBatKy'),
    (14, 2, N'permission', N'BaoCao.XuLy'),
    (15, 2, N'permission', N'NguoiDung.Xem'),
    (16, 3, N'permission', N'BaiDang.Tao');
SET IDENTITY_INSERT [quyenVaiTro] OFF;

/* ---------- 2. Địa chỉ ---------- */
-- thanhPho
SET IDENTITY_INSERT [thanhPho] ON;
INSERT INTO [thanhPho] ([idThanhPho], [tenThanhPho]) VALUES
    (1, N'Hà Nội'),
    (2, N'TP. Hồ Chí Minh'),
    (3, N'Đà Nẵng'),
    (4, N'Hải Phòng'),
    (5, N'Cần Thơ'),
    (6, N'Huế');
SET IDENTITY_INSERT [thanhPho] OFF;

-- phuongXa
SET IDENTITY_INSERT [phuongXa] ON;
INSERT INTO [phuongXa] ([idPhuongXa], [idThanhPho], [tenPhuongXa]) VALUES
    (1, 1, N'Phường Hoàn Kiếm'),
    (2, 1, N'Phường Ba Đình'),
    (3, 1, N'Phường Cầu Giấy'),
    (4, 1, N'Phường Đống Đa'),
    (5, 1, N'Phường Hai Bà Trưng'),
    (6, 1, N'Phường Thanh Xuân'),
    (7, 2, N'Phường Sài Gòn'),
    (8, 2, N'Phường Bến Thành'),
    (9, 2, N'Phường Tân Định'),
    (10, 2, N'Phường Bình Thạnh'),
    (11, 2, N'Phường Thủ Đức'),
    (12, 2, N'Phường Gò Vấp'),
    (13, 3, N'Phường Hải Châu'),
    (14, 3, N'Phường Thanh Khê'),
    (15, 3, N'Phường Sơn Trà'),
    (16, 3, N'Phường Ngũ Hành Sơn'),
    (17, 4, N'Phường Hồng Bàng'),
    (18, 4, N'Phường Lê Chân'),
    (19, 4, N'Phường Ngô Quyền'),
    (20, 5, N'Phường Ninh Kiều'),
    (21, 5, N'Phường Cái Khế'),
    (22, 5, N'Phường Bình Thủy'),
    (23, 6, N'Phường Thuận Hóa'),
    (24, 6, N'Phường Phú Xuân'),
    (25, 6, N'Phường Vỹ Dạ');
SET IDENTITY_INSERT [phuongXa] OFF;

/* ---------- 3. Danh mục, hãng, dòng sản phẩm, thuộc tính ---------- */
-- danhMuc
SET IDENTITY_INSERT [danhMuc] ON;
INSERT INTO [danhMuc] ([idDanhMuc], [idDanhMucCha], [tenDanhMuc], [anhDanhMuc], [trangThai], [ngayTao]) VALUES
    (1, NULL, N'Đồ điện tử', N'https://picsum.photos/seed/dm-do-dien-tu/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (2, 1, N'Điện thoại', N'https://picsum.photos/seed/dm-dien-thoai/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (3, 1, N'Máy tính bảng', N'https://picsum.photos/seed/dm-may-tinh-bang/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (4, 1, N'Laptop', N'https://picsum.photos/seed/dm-laptop/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (5, 1, N'Âm thanh & Tai nghe', N'https://picsum.photos/seed/dm-am-thanh/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (6, NULL, N'Xe cộ', N'https://picsum.photos/seed/dm-xe-co/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (7, 6, N'Xe máy', N'https://picsum.photos/seed/dm-xe-may/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (8, 6, N'Ô tô', N'https://picsum.photos/seed/dm-o-to/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (9, 6, N'Xe đạp', N'https://picsum.photos/seed/dm-xe-dap/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (10, NULL, N'Đồ gia dụng & Nội thất', N'https://picsum.photos/seed/dm-gia-dung-noi-that/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (11, 10, N'Nội thất', N'https://picsum.photos/seed/dm-noi-that/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (12, 10, N'Đồ gia dụng', N'https://picsum.photos/seed/dm-do-gia-dung/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (13, NULL, N'Thời trang', N'https://picsum.photos/seed/dm-thoi-trang/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (14, 13, N'Quần áo', N'https://picsum.photos/seed/dm-quan-ao/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (15, 13, N'Giày dép', N'https://picsum.photos/seed/dm-giay-dep/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (16, 13, N'Đồng hồ', N'https://picsum.photos/seed/dm-dong-ho/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (17, NULL, N'Thú cưng', N'https://picsum.photos/seed/dm-thu-cung/200/200', N'HoatDong', DATEADD(DAY, -200, @now)),
    (18, NULL, N'Sách & Văn phòng phẩm', N'https://picsum.photos/seed/dm-sach-van-phong-pham/200/200', N'HoatDong', DATEADD(DAY, -200, @now));
SET IDENTITY_INSERT [danhMuc] OFF;

-- hang
SET IDENTITY_INSERT [hang] ON;
INSERT INTO [hang] ([idHang], [tenHang], [logo], [trangThai]) VALUES
    (1, N'Apple', N'https://picsum.photos/seed/hang-apple/120/120', N'HoatDong'),
    (2, N'Samsung', N'https://picsum.photos/seed/hang-samsung/120/120', N'HoatDong'),
    (3, N'Xiaomi', N'https://picsum.photos/seed/hang-xiaomi/120/120', N'HoatDong'),
    (4, N'OPPO', N'https://picsum.photos/seed/hang-oppo/120/120', N'HoatDong'),
    (5, N'Dell', N'https://picsum.photos/seed/hang-dell/120/120', N'HoatDong'),
    (6, N'Lenovo', N'https://picsum.photos/seed/hang-lenovo/120/120', N'HoatDong'),
    (7, N'Asus', N'https://picsum.photos/seed/hang-asus/120/120', N'HoatDong'),
    (8, N'Sony', N'https://picsum.photos/seed/hang-sony/120/120', N'HoatDong'),
    (9, N'Honda', N'https://picsum.photos/seed/hang-honda/120/120', N'HoatDong'),
    (10, N'Yamaha', N'https://picsum.photos/seed/hang-yamaha/120/120', N'HoatDong'),
    (11, N'Toyota', N'https://picsum.photos/seed/hang-toyota/120/120', N'HoatDong'),
    (12, N'Giant', N'https://picsum.photos/seed/hang-giant/120/120', N'HoatDong'),
    (13, N'Casio', N'https://picsum.photos/seed/hang-casio/120/120', N'HoatDong'),
    (14, N'Nike', N'https://picsum.photos/seed/hang-nike/120/120', N'HoatDong'),
    (15, N'Panasonic', N'https://picsum.photos/seed/hang-panasonic/120/120', N'HoatDong'),
    (16, N'Nokia', N'https://picsum.photos/seed/hang-nokia/120/120', N'NgungHoatDong');
SET IDENTITY_INSERT [hang] OFF;

-- dongSanPham
SET IDENTITY_INSERT [dongSanPham] ON;
INSERT INTO [dongSanPham] ([idDongSanPham], [tenDongSanPham], [trangThai], [idHang], [idDanhMuc]) VALUES
    (1, N'iPhone', N'HoatDong', 1, 2),
    (2, N'Galaxy S', N'HoatDong', 2, 2),
    (3, N'Galaxy Z', N'HoatDong', 2, 2),
    (4, N'Redmi Note', N'HoatDong', 3, 2),
    (5, N'OPPO Reno', N'HoatDong', 4, 2),
    (6, N'iPad', N'HoatDong', 1, 3),
    (7, N'Galaxy Tab', N'HoatDong', 2, 3),
    (8, N'MacBook', N'HoatDong', 1, 4),
    (9, N'Dell XPS', N'HoatDong', 5, 4),
    (10, N'ThinkPad', N'HoatDong', 6, 4),
    (11, N'Asus ROG', N'HoatDong', 7, 4),
    (12, N'Sony WH', N'HoatDong', 8, 5),
    (13, N'AirPods', N'HoatDong', 1, 5),
    (14, N'Honda Vision', N'HoatDong', 9, 7),
    (15, N'Honda SH', N'HoatDong', 9, 7),
    (16, N'Yamaha Exciter', N'HoatDong', 10, 7),
    (17, N'Toyota Vios', N'HoatDong', 11, 8),
    (18, N'Giant ATX', N'HoatDong', 12, 9),
    (19, N'Casio G-Shock', N'HoatDong', 13, 16),
    (20, N'Nike Air Force', N'HoatDong', 14, 15),
    (21, N'Tủ lạnh Panasonic', N'HoatDong', 15, 12);
SET IDENTITY_INSERT [dongSanPham] OFF;

-- dongCuThe
SET IDENTITY_INSERT [dongCuThe] ON;
INSERT INTO [dongCuThe] ([idDongCuThe], [tenDongCuThe], [trangThai], [idDongSanPham]) VALUES
    (1, N'iPhone 13', N'HoatDong', 1),
    (2, N'iPhone 14 Pro', N'HoatDong', 1),
    (3, N'iPhone 15 Pro Max', N'HoatDong', 1),
    (4, N'Galaxy S23 Ultra', N'HoatDong', 2),
    (5, N'Galaxy S24', N'HoatDong', 2),
    (6, N'Galaxy Z Flip5', N'HoatDong', 3),
    (7, N'Redmi Note 13 Pro', N'HoatDong', 4),
    (8, N'OPPO Reno11', N'HoatDong', 5),
    (9, N'iPad Air 5', N'HoatDong', 6),
    (10, N'iPad Pro 11 M2', N'HoatDong', 6),
    (11, N'Galaxy Tab S9', N'HoatDong', 7),
    (12, N'MacBook Air M2', N'HoatDong', 8),
    (13, N'MacBook Pro 14 M3', N'HoatDong', 8),
    (14, N'XPS 13 9315', N'HoatDong', 9),
    (15, N'ThinkPad X1 Carbon Gen 10', N'HoatDong', 10),
    (16, N'ROG Strix G15', N'HoatDong', 11),
    (17, N'WH-1000XM5', N'HoatDong', 12),
    (18, N'AirPods Pro 2', N'HoatDong', 13),
    (19, N'Vision 2022', N'HoatDong', 14),
    (20, N'SH 160i', N'HoatDong', 15),
    (21, N'Exciter 155 VVA', N'HoatDong', 16),
    (22, N'Vios 1.5G 2020', N'HoatDong', 17),
    (23, N'ATX 830', N'HoatDong', 18),
    (24, N'GA-2100', N'HoatDong', 19),
    (25, N'Air Force 1 ''07', N'HoatDong', 20),
    (26, N'NR-BX410', N'HoatDong', 21);
SET IDENTITY_INSERT [dongCuThe] OFF;

-- thuocTinhSanPham
SET IDENTITY_INSERT [thuocTinhSanPham] ON;
INSERT INTO [thuocTinhSanPham] ([idThuocTinh], [idDanhMuc], [idThuocTinhCha], [tenThuocTinh], [kieuDuLieu], [danhSachGiaTriLuaChon], [batBuoc], [thuTu], [trangThai], [ngayTao]) VALUES
    (1, NULL, NULL, N'Tình trạng', N'Select', N'["Mới","Như mới (99%)","Đã sử dụng (tốt)","Đã sử dụng (có lỗi nhỏ)"]', 1, 1, N'HoatDong', DATEADD(DAY, -200, @now)),
    (2, NULL, NULL, N'Bảo hành', N'Select', N'["Còn bảo hành hãng","Bảo hành cửa hàng","Hết bảo hành"]', 0, 2, N'HoatDong', DATEADD(DAY, -200, @now)),
    (3, 2, NULL, N'Dung lượng', N'Select', N'["64GB","128GB","256GB","512GB","1TB"]', 1, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (4, 2, NULL, N'Màu sắc', N'Text', N'[]', 0, 4, N'HoatDong', DATEADD(DAY, -200, @now)),
    (5, 2, NULL, N'Phiên bản', N'Select', N'["Quốc tế","VN/A","Lock"]', 0, 5, N'HoatDong', DATEADD(DAY, -200, @now)),
    (7, 4, NULL, N'CPU', N'Text', N'[]', 1, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (8, 4, NULL, N'RAM', N'Select', N'["8GB","16GB","32GB","64GB"]', 1, 4, N'HoatDong', DATEADD(DAY, -200, @now)),
    (9, 4, NULL, N'Ổ cứng', N'Select', N'["256GB SSD","512GB SSD","1TB SSD"]', 1, 5, N'HoatDong', DATEADD(DAY, -200, @now)),
    (10, 4, NULL, N'Màn hình', N'Text', N'[]', 0, 6, N'HoatDong', DATEADD(DAY, -200, @now)),
    (11, 7, NULL, N'Năm đăng ký', N'Number', N'[]', 1, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (12, 7, NULL, N'Số km đã đi', N'Number', N'[]', 0, 4, N'HoatDong', DATEADD(DAY, -200, @now)),
    (13, 7, NULL, N'Biển số tỉnh', N'Text', N'[]', 0, 5, N'HoatDong', DATEADD(DAY, -200, @now)),
    (14, 8, NULL, N'Năm sản xuất', N'Number', N'[]', 1, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (15, 8, NULL, N'Số km đã đi', N'Number', N'[]', 0, 4, N'HoatDong', DATEADD(DAY, -200, @now)),
    (16, 8, NULL, N'Hộp số', N'Select', N'["Số sàn","Số tự động"]', 1, 5, N'HoatDong', DATEADD(DAY, -200, @now)),
    (17, 15, NULL, N'Size', N'Select', N'["38","39","40","41","42","43"]', 1, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (18, 5, NULL, N'Kết nối', N'Select', N'["Bluetooth","Có dây","Bluetooth + Có dây"]', 0, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (19, 3, NULL, N'Dung lượng', N'Select', N'["64GB","128GB","256GB","512GB"]', 1, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (20, 9, NULL, N'Kích thước khung', N'Select', N'["S","M","L"]', 0, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (21, 12, NULL, N'Dung tích', N'Text', N'[]', 0, 3, N'HoatDong', DATEADD(DAY, -200, @now)),
    (6, 2, 1, N'Dung lượng pin (%)', N'Number', N'[]', 0, 6, N'HoatDong', DATEADD(DAY, -200, @now));
SET IDENTITY_INSERT [thuocTinhSanPham] OFF;

/* ---------- 4. Dịch vụ & phương thức thanh toán ---------- */
-- dichVu
SET IDENTITY_INSERT [dichVu] ON;
INSERT INTO [dichVu] ([idDichVu], [tenDichVu], [gia], [thoiGianDichVu], [luotDay], [luotDang], [ngayTao], [trangThai]) VALUES
    (1, N'Gói Tuần', 50000, 7, 15, 45, DATEADD(DAY, -200, @now), N'HoatDong'),
    (2, N'Gói Tháng', 120000, 30, 45, 100, DATEADD(DAY, -200, @now), N'HoatDong'),
    (3, N'Gói Dài Hạn', 299000, 90, 100, 300, DATEADD(DAY, -200, @now), N'HoatDong'),
    (4, N'Gói Khởi Đầu (ngừng bán)', 30000, 7, 5, 20, DATEADD(DAY, -200, @now), N'NgungHoatDong');
SET IDENTITY_INSERT [dichVu] OFF;

-- phuongThucThanhToan
SET IDENTITY_INSERT [phuongThucThanhToan] ON;
INSERT INTO [phuongThucThanhToan] ([idPhuongThucTT], [tenPhuongThuc], [moTa], [trangThai], [ngayTao]) VALUES
    (1, N'VNPay', N'Thanh toán qua cổng VNPay (ATM nội địa, Visa/Master, QR)', N'HoatDong', DATEADD(DAY, -200, @now)),
    (2, N'MoMo', N'Thanh toán bằng ví điện tử MoMo', N'HoatDong', DATEADD(DAY, -200, @now)),
    (3, N'ZaloPay', N'Thanh toán bằng ví ZaloPay', N'HoatDong', DATEADD(DAY, -200, @now)),
    (4, N'Chuyển khoản ngân hàng', N'Chuyển khoản thủ công, quản trị viên xác nhận', N'NgungHoatDong', DATEADD(DAY, -200, @now));
SET IDENTITY_INSERT [phuongThucThanhToan] OFF;

/* ---------- 5. Người dùng (nguoiDung / nguoiDung_vaiTro / dangNhapNgoai) ---------- */
-- nguoiDung
SET IDENTITY_INSERT [nguoiDung] ON;
INSERT INTO [nguoiDung] ([idNguoiDung], [anhNguoiDung], [tenGianHang], [diaChiChiTiet], [gioiThieu], [idThanhPho], [idPhuongXa], [hoTen], [soDienThoai], [ngaySinh], [gioiTinh], [luotDang], [luotDay], [ngayTao], [trangThai], [userName], [normalizedUserName], [email], [normalizedEmail], [emailConfirmed], [passWord], [securityStamp], [concurrencyStamp], [phoneNumber], [phoneNumberConfirmed], [twoFactorEnabled], [lockoutEnd], [lockoutEnabled], [accessFailedCount]) VALUES
    (1, N'https://i.pravatar.cc/150?u=admin@chodocu.vn', NULL, NULL, N'Tài khoản quản trị hệ thống Chợ Đồ Cũ.', 1, 1, N'Quản trị viên', N'0900000001', CAST('1990-01-01' AS datetime2), N'Nam', 0, 0, DATEADD(DAY, -180, @now), N'HoatDong', N'admin@chodocu.vn', N'ADMIN@CHODOCU.VN', N'admin@chodocu.vn', N'ADMIN@CHODOCU.VN', 1, N'$2a$10$Id4hPXVsZnlp9hHIFQ12m.xeoO7bd4ypQCBsxBbnOnb7J1hnifuXm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0900000001', 1, 0, NULL, 1, 0),
    (2, N'https://i.pravatar.cc/150?u=moderator@chodocu.vn', NULL, NULL, N'Điều hành viên duyệt tin khu vực phía Nam.', 2, 7, N'Trần Thị Mai Anh', N'0900000002', CAST('1994-05-12' AS datetime2), N'Nữ', 0, 0, DATEADD(DAY, -170, @now), N'HoatDong', N'moderator@chodocu.vn', N'MODERATOR@CHODOCU.VN', N'moderator@chodocu.vn', N'MODERATOR@CHODOCU.VN', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0900000002', 1, 0, NULL, 1, 0),
    (3, N'https://i.pravatar.cc/150?u=an.nguyen@example.com', N'An Mobile Cầu Giấy', N'Số 13 đường số 3, Phường Cầu Giấy', N'Chuyên điện thoại, xe máy cũ chính chủ. Bao test 7 ngày.', 1, 3, N'Nguyễn Văn An', N'0912345601', CAST('1995-03-20' AS datetime2), N'Nam', 43, 12, DATEADD(DAY, -150, @now), N'HoatDong', N'an.nguyen@example.com', N'AN.NGUYEN@EXAMPLE.COM', N'an.nguyen@example.com', N'AN.NGUYEN@EXAMPLE.COM', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345601', 1, 0, NULL, 1, 0),
    (4, N'https://i.pravatar.cc/150?u=binh.le@example.com', NULL, NULL, N'Thanh lý đồ cá nhân, giá mềm.', 2, 10, N'Lê Thị Bình', N'0912345602', CAST('1998-07-08' AS datetime2), N'Nữ', 5, 0, DATEADD(DAY, -120, @now), N'HoatDong', N'binh.le@example.com', N'BINH.LE@EXAMPLE.COM', N'binh.le@example.com', N'BINH.LE@EXAMPLE.COM', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345602', 1, 0, NULL, 1, 0),
    (5, N'https://i.pravatar.cc/150?u=chau.pham@example.com', NULL, NULL, NULL, 3, 13, N'Phạm Minh Châu', N'0912345603', CAST('1992-11-02' AS datetime2), N'Nữ', 5, 0, DATEADD(DAY, -100, @now), N'HoatDong', N'chau.pham@example.com', N'CHAU.PHAM@EXAMPLE.COM', N'chau.pham@example.com', N'CHAU.PHAM@EXAMPLE.COM', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345603', 1, 0, NULL, 1, 0),
    (6, N'https://i.pravatar.cc/150?u=dung.hoang@example.com', N'Dũng Laptop', N'Số 16 đường số 6, Phường Đống Đa', N'Laptop cũ nhập khẩu, bảo hành 3 tháng.', 1, 4, N'Hoàng Đức Dũng', N'0912345604', CAST('1989-09-15' AS datetime2), N'Nam', 97, 44, DATEADD(DAY, -90, @now), N'HoatDong', N'dung.hoang@example.com', N'DUNG.HOANG@EXAMPLE.COM', N'dung.hoang@example.com', N'DUNG.HOANG@EXAMPLE.COM', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345604', 1, 0, NULL, 1, 0),
    (7, N'https://i.pravatar.cc/150?u=nhung.vo@example.com', NULL, NULL, NULL, 2, 11, N'Võ Thị Hồng Nhung', N'0912345605', CAST('2000-02-29' AS datetime2), N'Nữ', 5, 0, DATEADD(DAY, -75, @now), N'HoatDong', N'nhung.vo@example.com', N'NHUNG.VO@EXAMPLE.COM', N'nhung.vo@example.com', N'NHUNG.VO@EXAMPLE.COM', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345605', 1, 0, NULL, 1, 0),
    (8, N'https://i.pravatar.cc/150?u=huy.dang@example.com', NULL, NULL, N'Dân chơi xe Cần Thơ.', 5, 20, N'Đặng Quốc Huy', N'0912345606', CAST('1997-12-24' AS datetime2), N'Nam', 5, 0, DATEADD(DAY, -60, @now), N'HoatDong', N'huy.dang@example.com', N'HUY.DANG@EXAMPLE.COM', N'huy.dang@example.com', N'HUY.DANG@EXAMPLE.COM', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345606', 1, 0, NULL, 1, 0),
    (9, N'https://i.pravatar.cc/150?u=ha.bui@gmail.com', NULL, NULL, NULL, 4, 18, N'Bùi Thanh Hà', N'0912345607', CAST('2001-06-01' AS datetime2), N'Nữ', 5, 0, DATEADD(DAY, -30, @now), N'HoatDong', N'ha.bui@gmail.com', N'HA.BUI@GMAIL.COM', N'ha.bui@gmail.com', N'HA.BUI@GMAIL.COM', 1, NULL, UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345607', 1, 0, NULL, 1, 0),
    (10, N'https://i.pravatar.cc/150?u=khoa.ngo@example.com', NULL, NULL, NULL, 6, 23, N'Ngô Văn Khoa', N'0912345608', CAST('1985-04-30' AS datetime2), N'Nam', 5, 0, DATEADD(DAY, -200, @now), N'Khoa', N'khoa.ngo@example.com', N'KHOA.NGO@EXAMPLE.COM', N'khoa.ngo@example.com', N'KHOA.NGO@EXAMPLE.COM', 1, N'$2a$10$JG0zyiHfb.nuQsnqNRZX/uMmH0bOF3PKBCwCYOZX4g3lQa.Yjiirm', UPPER(CONVERT(nvarchar(36), NEWID())), CONVERT(nvarchar(36), NEWID()), N'0912345608', 1, 0, NULL, 1, 0);
SET IDENTITY_INSERT [nguoiDung] OFF;

-- nguoiDung_vaiTro
INSERT INTO [nguoiDung_vaiTro] ([userId], [roleId]) VALUES
    (1, 1),
    (2, 2),
    (3, 3),
    (4, 3),
    (5, 3),
    (6, 3),
    (7, 3),
    (8, 3),
    (9, 3),
    (10, 3);

-- dangNhapNgoai
INSERT INTO [dangNhapNgoai] ([loginProvider], [providerKey], [providerDisplayName], [userId]) VALUES
    (N'Google', N'109876543210987654321', N'Google', 9);

-- thuocTinhNguoiDung
SET IDENTITY_INSERT [thuocTinhNguoiDung] ON;
INSERT INTO [thuocTinhNguoiDung] ([id], [userId], [claimType], [claimValue]) VALUES
    (1, 3, N'gianHang.xacMinh', N'true'),
    (2, 6, N'gianHang.xacMinh', N'true');
SET IDENTITY_INSERT [thuocTinhNguoiDung] OFF;

/* ---------- 6. Sản phẩm & bài đăng ---------- */
-- sanPham
SET IDENTITY_INSERT [sanPham] ON;
INSERT INTO [sanPham] ([idSanPham], [idDanhMuc], [idHang], [idDongSanPham], [idDongCuThe], [tenSanPham], [giaTien], [moTa]) VALUES
    (1, 2, 1, 1, 2, N'iPhone 14 Pro 256GB Tím', 17500000, N'Máy quốc tế, chưa sửa chữa, Face ID nhạy. Tặng kèm ốp lưng và cường lực. Bao test 7 ngày, giao dịch trực tiếp tại cửa hàng.'),
    (2, 2, 1, 1, 3, N'iPhone 15 Pro Max 256GB Titan tự nhiên', 24900000, N'Máy VN/A mua tại TGDĐ, còn hộp và hóa đơn. Pin 96%, không trầy xước. Có hỗ trợ trả góp qua thẻ tín dụng.'),
    (3, 2, 2, 2, 4, N'Samsung Galaxy S23 Ultra 256GB', 13900000, N'Dùng kỹ, màn hình không ám, camera zoom 100x chụp nét. Lý do bán: lên đời. Ưu tiên giao dịch quanh Bình Thạnh.'),
    (4, 2, 2, 3, 6, N'Samsung Galaxy Z Flip5 256GB', 9800000, N'Máy nữ dùng, giữ gìn cẩn thận. Màn phụ lớn tiện xem thông báo. Fullbox, sạc nhanh 25W.'),
    (5, 2, 3, 4, 7, N'Xiaomi Redmi Note 13 Pro 8/256GB', 4500000, N'Mua được 2 tháng, còn bảo hành Xiaomi 10 tháng. Camera 200MP, sạc 67W. Không ngại xa, có ship COD.'),
    (6, 2, 1, 1, 1, N'iPhone 13 128GB Hồng', 9200000, N'Máy chính chủ dùng từ mới, chưa thay linh kiện. Màn hình có 1 vết xước nhỏ không đáng kể.'),
    (7, 3, 1, 6, 9, N'iPad Air 5 M1 64GB Wifi', 9500000, N'Phù hợp học online, vẽ. Tặng kèm Smart Keyboard Folio. Máy không cấn móp.'),
    (8, 4, 1, 8, 12, N'MacBook Air M2 8GB/256GB Midnight', 18500000, N'Máy như mới, pin sạc 52 lần, còn bảo hành Apple 4 tháng. Fullbox. Hỗ trợ cài phần mềm miễn phí.'),
    (9, 4, 5, 9, 14, N'Dell XPS 13 9315 i7-1250U 16GB/512GB', 16000000, N'Hàng nhập Mỹ, ngoại hình 98%. Màn 13.4 inch FHD+. Bảo hành cửa hàng 3 tháng, lỗi 1 đổi 1 trong 15 ngày.'),
    (10, 4, 6, 10, 15, N'Lenovo ThinkPad X1 Carbon Gen 10', 15500000, N'Máy doanh nhân siêu bền, bàn phím gõ sướng. Pin 6-7 tiếng.'),
    (11, 4, 7, 11, 16, N'Asus ROG Strix G15 R7 RTX 3060', 19000000, N'Chiến mọi game AAA, màn 165Hz. Đã vệ sinh, thay keo tản nhiệt. Tặng balo và chuột gaming.'),
    (12, 5, 8, 12, 17, N'Tai nghe Sony WH-1000XM5', 5200000, N'Chống ồn đỉnh, pin 30 giờ. Mua tại Sony Store, còn hộp và túi đựng. Ít dùng nên còn rất mới.'),
    (13, 5, 1, 13, 18, N'AirPods Pro 2 USB-C', 3600000, N'Đã đổi sang tai nghe khác nên bán lại. Pin còn tốt, chống ồn hoạt động bình thường.'),
    (14, 7, 9, 14, 19, N'Honda Vision 2022 bản cao cấp', 28500000, N'Xe chính chủ, giấy tờ đầy đủ, máy móc zin chưa bung. Bảo dưỡng định kỳ tại Head Honda.'),
    (15, 7, 9, 15, 20, N'Honda SH 160i ABS 2023', 92000000, N'Xe đi lướt 3.500km, còn bảo hành hãng. Đầy đủ giấy tờ, hỗ trợ sang tên nhanh trong ngày.'),
    (16, 7, 10, 16, 21, N'Yamaha Exciter 155 VVA 2021', 39000000, N'Xe đi giữ gìn, chưa đụng chạm. Đã thay nhớt, lốp mới. Giá có thương lượng cho người thiện chí.'),
    (17, 8, 11, 17, 22, N'Toyota Vios 1.5G CVT 2020', 445000000, N'Xe gia đình đi kỹ, odo 45.000km, bảo dưỡng chính hãng đầy đủ. Bao check hãng, không đâm đụng ngập nước.'),
    (18, 9, 12, 18, 23, N'Xe đạp địa hình Giant ATX 830', 5500000, N'Khung nhôm nhẹ, phanh đĩa cơ, 24 tốc độ. Phù hợp người cao 1m65 - 1m78.'),
    (19, 16, 13, 19, 24, N'Đồng hồ Casio G-Shock GA-2100', 1900000, N'Mua tại cửa hàng Casio chính hãng, còn thẻ bảo hành. Đeo ít, dây không nứt.'),
    (20, 15, 14, 20, 25, N'Giày Nike Air Force 1 ''07 trắng size 42', 1200000, N'Mua nhầm size nên bán lại, hàng chính hãng có bill. Đế còn mới, không ố vàng.'),
    (21, 12, 15, 21, 26, N'Tủ lạnh Panasonic Inverter 410L NR-BX410', 7500000, N'Chuyển nhà nên thanh lý, tủ chạy êm, làm đá nhanh. Hỗ trợ vận chuyển nội thành Huế.'),
    (22, 11, NULL, NULL, NULL, N'Sofa da 3 chỗ màu nâu', 4500000, N'Sofa dùng 1 năm, da không bong tróc, đệm êm. Khách tự vận chuyển, có thể hỗ trợ tìm xe ba gác.'),
    (23, 17, NULL, NULL, NULL, N'Mèo Anh lông ngắn 3 tháng tuổi', 3500000, N'Bé ăn hạt tốt, đi vệ sinh đúng chỗ. Có sổ tiêm và tặng kèm cát, thức ăn. Chỉ nhận đặt cọc sau khi xem mèo.'),
    (24, 14, NULL, NULL, NULL, N'Áo khoác gió nam size L', 250000, N'Áo mặc vài lần, chống nước nhẹ, có mũ tháo rời. Phù hợp đi xe máy mùa mưa.');
SET IDENTITY_INSERT [sanPham] OFF;

-- baiDang (maTin = 'CD' + 5 chữ số lấy từ sequence dbo.maTinSequence)
SET IDENTITY_INSERT [baiDang] ON;
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (1, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 3, 1, 2, 1, 3, 1, N'iPhone 14 Pro 256GB Tím, pin 89%, máy zin đẹp 99%', N'Máy quốc tế, chưa sửa chữa, Face ID nhạy. Tặng kèm ốp lưng và cường lực. Bao test 7 ngày, giao dịch trực tiếp tại cửa hàng.', N'iPhone 14 Pro 256GB Tím. Máy quốc tế, chưa sửa chữa, Face ID nhạy. Tặng kèm ốp lưng và cường lực. Bao test 7 ngày, giao dịch trực tiếp tại cửa hàng.', 17500000, 1, 0, N'Quận Cầu Giấy', N'Phường Cầu Giấy, Hà Nội', N'Số 7 ngõ 3, Phường Cầu Giấy, Hà Nội', N'0912345601', 1, 356, DATEADD(DAY, -2, DATEADD(HOUR, -1, @now)), DATEADD(DAY, -2, @now), DATEADD(DAY, -2, DATEADD(HOUR, 1, @now)), DATEADD(DAY, 28, @now), NULL, N'DaDuyet', DATEADD(DAY, -2, DATEADD(HOUR, 1, @now)));
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (2, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 3, 2, 2, 1, 3, 1, N'iPhone 15 Pro Max 256GB VN/A còn bảo hành hãng 6 tháng', N'Máy VN/A mua tại TGDĐ, còn hộp và hóa đơn. Pin 96%, không trầy xước. Có hỗ trợ trả góp qua thẻ tín dụng.', N'iPhone 15 Pro Max 256GB Titan tự nhiên. Máy VN/A mua tại TGDĐ, còn hộp và hóa đơn. Pin 96%, không trầy xước. Có hỗ trợ trả góp qua thẻ tín dụng.', 24900000, 0, 1, N'Quận Cầu Giấy', N'Phường Cầu Giấy, Hà Nội', N'Số 14 ngõ 4, Phường Cầu Giấy, Hà Nội', N'0912345601', 1, 512, DATEADD(DAY, -1, DATEADD(HOUR, -2, @now)), DATEADD(DAY, -1, DATEADD(HOUR, -1, @now)), DATEADD(DAY, -1, DATEADD(HOUR, 1, @now)), DATEADD(DAY, 29, @now), NULL, N'DaDuyet', DATEADD(DAY, -1, DATEADD(HOUR, 1, @now)));
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (3, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 4, 3, 2, 2, 10, NULL, N'Galaxy S23 Ultra 256GB xanh, kèm bút S-Pen zin', N'Dùng kỹ, màn hình không ám, camera zoom 100x chụp nét. Lý do bán: lên đời. Ưu tiên giao dịch quanh Bình Thạnh.', N'Samsung Galaxy S23 Ultra 256GB. Dùng kỹ, màn hình không ám, camera zoom 100x chụp nét. Lý do bán: lên đời. Ưu tiên giao dịch quanh Bình Thạnh.', 13900000, 1, 0, N'Quận Bình Thạnh', N'Phường Bình Thạnh, TP. Hồ Chí Minh', N'Số 21 ngõ 5, Phường Bình Thạnh, TP. Hồ Chí Minh', N'0912345602', 1, 210, DATEADD(DAY, -6, DATEADD(HOUR, -3, @now)), DATEADD(DAY, -6, DATEADD(HOUR, -2, @now)), NULL, DATEADD(DAY, 24, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (4, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 7, 4, 2, 2, 11, NULL, N'Galaxy Z Flip5 256GB tím pastel, nếp gấp mờ', N'Máy nữ dùng, giữ gìn cẩn thận. Màn phụ lớn tiện xem thông báo. Fullbox, sạc nhanh 25W.', N'Samsung Galaxy Z Flip5 256GB. Máy nữ dùng, giữ gìn cẩn thận. Màn phụ lớn tiện xem thông báo. Fullbox, sạc nhanh 25W.', 9800000, 1, 0, N'TP. Thủ Đức', N'Phường Thủ Đức, TP. Hồ Chí Minh', N'Số 28 ngõ 6, Phường Thủ Đức, TP. Hồ Chí Minh', N'0912345605', 1, 98, DATEADD(DAY, -8, DATEADD(HOUR, -4, @now)), DATEADD(DAY, -8, DATEADD(HOUR, -3, @now)), NULL, DATEADD(DAY, 22, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (5, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 8, 5, 2, 5, 20, NULL, N'Redmi Note 13 Pro 8/256GB mới 99%, còn bảo hành', N'Mua được 2 tháng, còn bảo hành Xiaomi 10 tháng. Camera 200MP, sạc 67W. Không ngại xa, có ship COD.', N'Xiaomi Redmi Note 13 Pro 8/256GB. Mua được 2 tháng, còn bảo hành Xiaomi 10 tháng. Camera 200MP, sạc 67W. Không ngại xa, có ship COD.', 4500000, 1, 0, N'Quận Ninh Kiều', N'Phường Ninh Kiều, Cần Thơ', N'Số 35 ngõ 7, Phường Ninh Kiều, Cần Thơ', N'0912345606', 1, 0, DATEADD(HOUR, -5, @now), DATEADD(HOUR, -4, @now), NULL, NULL, NULL, N'ChoDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (6, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 5, 6, 2, 3, 13, NULL, N'iPhone 13 128GB hồng, máy đẹp, pin 87%', N'Máy chính chủ dùng từ mới, chưa thay linh kiện. Màn hình có 1 vết xước nhỏ không đáng kể.', N'iPhone 13 128GB Hồng. Máy chính chủ dùng từ mới, chưa thay linh kiện. Màn hình có 1 vết xước nhỏ không đáng kể.', 9200000, 1, 0, N'Quận Hải Châu', N'Phường Hải Châu, Đà Nẵng', N'Số 42 ngõ 8, Phường Hải Châu, Đà Nẵng', N'0912345603', 1, 143, DATEADD(DAY, -12, DATEADD(HOUR, -6, @now)), DATEADD(DAY, -12, DATEADD(HOUR, -5, @now)), NULL, DATEADD(DAY, 18, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (7, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 5, 7, 3, 3, 13, NULL, N'iPad Air 5 chip M1 64GB Wifi màu xanh, kèm bàn phím', N'Phù hợp học online, vẽ. Tặng kèm Smart Keyboard Folio. Máy không cấn móp.', N'iPad Air 5 M1 64GB Wifi. Phù hợp học online, vẽ. Tặng kèm Smart Keyboard Folio. Máy không cấn móp.', 9500000, 1, 0, N'Quận Hải Châu', N'Phường Hải Châu, Đà Nẵng', N'Số 49 ngõ 9, Phường Hải Châu, Đà Nẵng', N'0912345603', 1, 77, DATEADD(DAY, -9, DATEADD(HOUR, -7, @now)), DATEADD(DAY, -9, DATEADD(HOUR, -6, @now)), NULL, DATEADD(DAY, 21, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (8, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 6, 8, 4, 1, 4, 2, N'MacBook Air M2 8GB/256GB Midnight, sạc 52 lần', N'Máy như mới, pin sạc 52 lần, còn bảo hành Apple 4 tháng. Fullbox. Hỗ trợ cài phần mềm miễn phí.', N'MacBook Air M2 8GB/256GB Midnight. Máy như mới, pin sạc 52 lần, còn bảo hành Apple 4 tháng. Fullbox. Hỗ trợ cài phần mềm miễn phí.', 18500000, 0, 1, N'Quận Đống Đa', N'Phường Đống Đa, Hà Nội', N'Số 56 ngõ 10, Phường Đống Đa, Hà Nội', N'0912345604', 1, 420, DATEADD(DAY, -3, DATEADD(HOUR, -8, @now)), DATEADD(DAY, -3, DATEADD(HOUR, -7, @now)), DATEADD(DAY, -3, DATEADD(HOUR, 1, @now)), DATEADD(DAY, 27, @now), NULL, N'DaDuyet', DATEADD(DAY, -3, DATEADD(HOUR, 1, @now)));
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (9, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 6, 9, 4, 1, 4, NULL, N'Dell XPS 13 9315 i7 16GB/512GB, mỏng nhẹ 1.17kg', N'Hàng nhập Mỹ, ngoại hình 98%. Màn 13.4 inch FHD+. Bảo hành cửa hàng 3 tháng, lỗi 1 đổi 1 trong 15 ngày.', N'Dell XPS 13 9315 i7-1250U 16GB/512GB. Hàng nhập Mỹ, ngoại hình 98%. Màn 13.4 inch FHD+. Bảo hành cửa hàng 3 tháng, lỗi 1 đổi 1 trong 15 ngày.', 16000000, 1, 0, N'Quận Đống Đa', N'Phường Đống Đa, Hà Nội', N'Số 63 ngõ 11, Phường Đống Đa, Hà Nội', N'0912345604', 1, 188, DATEADD(DAY, -15, DATEADD(HOUR, -9, @now)), DATEADD(DAY, -15, DATEADD(HOUR, -8, @now)), NULL, DATEADD(DAY, 15, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (10, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 6, 10, 4, 1, 4, NULL, N'ThinkPad X1 Carbon Gen 10 i5 16GB/512GB', N'Máy doanh nhân siêu bền, bàn phím gõ sướng. Pin 6-7 tiếng.', N'Lenovo ThinkPad X1 Carbon Gen 10. Máy doanh nhân siêu bền, bàn phím gõ sướng. Pin 6-7 tiếng.', 15500000, 1, 0, N'Quận Đống Đa', N'Phường Đống Đa, Hà Nội', N'Số 70 ngõ 12, Phường Đống Đa, Hà Nội', N'0912345604', 1, 0, DATEADD(DAY, -4, DATEADD(HOUR, -10, @now)), DATEADD(DAY, -4, DATEADD(HOUR, -9, @now)), NULL, NULL, N'Ảnh minh họa lấy từ Internet, vui lòng đăng ảnh chụp thực tế sản phẩm.', N'TuChoi', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (11, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 8, 11, 4, 5, 20, NULL, N'Laptop gaming Asus ROG Strix G15 R7/16GB/RTX 3060', N'Chiến mọi game AAA, màn 165Hz. Đã vệ sinh, thay keo tản nhiệt. Tặng balo và chuột gaming.', N'Asus ROG Strix G15 R7 RTX 3060. Chiến mọi game AAA, màn 165Hz. Đã vệ sinh, thay keo tản nhiệt. Tặng balo và chuột gaming.', 19000000, 1, 0, N'Quận Ninh Kiều', N'Phường Ninh Kiều, Cần Thơ', N'Số 77 ngõ 13, Phường Ninh Kiều, Cần Thơ', N'0912345606', 1, 264, DATEADD(DAY, -11, DATEADD(HOUR, -11, @now)), DATEADD(DAY, -11, DATEADD(HOUR, -10, @now)), NULL, DATEADD(DAY, 19, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (12, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 4, 12, 5, 2, 10, NULL, N'Tai nghe chống ồn Sony WH-1000XM5 bạc, fullbox', N'Chống ồn đỉnh, pin 30 giờ. Mua tại Sony Store, còn hộp và túi đựng. Ít dùng nên còn rất mới.', N'Tai nghe Sony WH-1000XM5. Chống ồn đỉnh, pin 30 giờ. Mua tại Sony Store, còn hộp và túi đựng. Ít dùng nên còn rất mới.', 5200000, 0, 1, N'Quận Bình Thạnh', N'Phường Bình Thạnh, TP. Hồ Chí Minh', N'Số 84 ngõ 14, Phường Bình Thạnh, TP. Hồ Chí Minh', N'0912345602', 1, 132, DATEADD(DAY, -5, DATEADD(HOUR, -12, @now)), DATEADD(DAY, -5, DATEADD(HOUR, -11, @now)), NULL, DATEADD(DAY, 25, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (13, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 7, 13, 5, 2, 11, NULL, N'AirPods Pro 2 cổng USB-C chính hãng', N'Đã đổi sang tai nghe khác nên bán lại. Pin còn tốt, chống ồn hoạt động bình thường.', N'AirPods Pro 2 USB-C. Đã đổi sang tai nghe khác nên bán lại. Pin còn tốt, chống ồn hoạt động bình thường.', 3600000, 1, 0, N'TP. Thủ Đức', N'Phường Thủ Đức, TP. Hồ Chí Minh', N'Số 91 ngõ 15, Phường Thủ Đức, TP. Hồ Chí Minh', N'0912345605', 1, 61, DATEADD(DAY, -20, DATEADD(HOUR, -13, @now)), DATEADD(DAY, -20, DATEADD(HOUR, -12, @now)), NULL, DATEADD(DAY, 10, @now), NULL, N'DaAn', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (14, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 4, 14, 7, 2, 10, NULL, N'Honda Vision 2022 cao cấp, chạy 8.000km, biển TP.HCM', N'Xe chính chủ, giấy tờ đầy đủ, máy móc zin chưa bung. Bảo dưỡng định kỳ tại Head Honda.', N'Honda Vision 2022 bản cao cấp. Xe chính chủ, giấy tờ đầy đủ, máy móc zin chưa bung. Bảo dưỡng định kỳ tại Head Honda.', 28500000, 1, 0, N'Quận Bình Thạnh', N'Phường Bình Thạnh, TP. Hồ Chí Minh', N'Số 98 ngõ 16, Phường Bình Thạnh, TP. Hồ Chí Minh', N'0912345602', 1, 301, DATEADD(DAY, -7, DATEADD(HOUR, -14, @now)), DATEADD(DAY, -7, DATEADD(HOUR, -13, @now)), NULL, DATEADD(DAY, 23, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (15, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 3, 15, 7, 1, 3, 1, N'Honda SH 160i ABS 2023 đen nhám, biển Hà Nội', N'Xe đi lướt 3.500km, còn bảo hành hãng. Đầy đủ giấy tờ, hỗ trợ sang tên nhanh trong ngày.', N'Honda SH 160i ABS 2023. Xe đi lướt 3.500km, còn bảo hành hãng. Đầy đủ giấy tờ, hỗ trợ sang tên nhanh trong ngày.', 92000000, 0, 0, N'Quận Cầu Giấy', N'Phường Cầu Giấy, Hà Nội', N'Số 105 ngõ 17, Phường Cầu Giấy, Hà Nội', N'0912345601', 1, 645, DATEADD(DAY, -3, DATEADD(HOUR, -15, @now)), DATEADD(DAY, -3, DATEADD(HOUR, -14, @now)), DATEADD(DAY, -3, DATEADD(HOUR, 1, @now)), DATEADD(DAY, 27, @now), NULL, N'DaDuyet', DATEADD(DAY, -3, DATEADD(HOUR, 1, @now)));
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (16, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 8, 16, 7, 5, 21, NULL, N'Yamaha Exciter 155 VVA 2021 xanh GP, máy zin', N'Xe đi giữ gìn, chưa đụng chạm. Đã thay nhớt, lốp mới. Giá có thương lượng cho người thiện chí.', N'Yamaha Exciter 155 VVA 2021. Xe đi giữ gìn, chưa đụng chạm. Đã thay nhớt, lốp mới. Giá có thương lượng cho người thiện chí.', 39000000, 1, 0, N'Quận Ninh Kiều', N'Phường Cái Khế, Cần Thơ', N'Số 112 ngõ 18, Phường Cái Khế, Cần Thơ', N'0912345606', 1, 0, DATEADD(HOUR, -16, @now), DATEADD(HOUR, -15, @now), NULL, NULL, NULL, N'ChoDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (17, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 5, 17, 8, 3, 14, NULL, N'Toyota Vios 1.5G CVT 2020 trắng, 1 chủ từ đầu', N'Xe gia đình đi kỹ, odo 45.000km, bảo dưỡng chính hãng đầy đủ. Bao check hãng, không đâm đụng ngập nước.', N'Toyota Vios 1.5G CVT 2020. Xe gia đình đi kỹ, odo 45.000km, bảo dưỡng chính hãng đầy đủ. Bao check hãng, không đâm đụng ngập nước.', 445000000, 1, 0, N'Quận Thanh Khê', N'Phường Thanh Khê, Đà Nẵng', N'Số 119 ngõ 19, Phường Thanh Khê, Đà Nẵng', N'0912345603', 1, 389, DATEADD(DAY, -14, DATEADD(HOUR, -17, @now)), DATEADD(DAY, -14, DATEADD(HOUR, -16, @now)), NULL, DATEADD(DAY, 16, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (18, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 7, 18, 9, 2, 12, NULL, N'Xe đạp địa hình Giant ATX 830 size M, groupset Shimano', N'Khung nhôm nhẹ, phanh đĩa cơ, 24 tốc độ. Phù hợp người cao 1m65 - 1m78.', N'Xe đạp địa hình Giant ATX 830. Khung nhôm nhẹ, phanh đĩa cơ, 24 tốc độ. Phù hợp người cao 1m65 - 1m78.', 5500000, 1, 0, N'Quận Gò Vấp', N'Phường Gò Vấp, TP. Hồ Chí Minh', N'Số 126 ngõ 20, Phường Gò Vấp, TP. Hồ Chí Minh', N'0912345605', 1, 54, DATEADD(DAY, -18, DATEADD(HOUR, -18, @now)), DATEADD(DAY, -18, DATEADD(HOUR, -17, @now)), NULL, DATEADD(DAY, 12, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (19, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 9, 19, 16, 4, 18, NULL, N'Casio G-Shock GA-2100-1A1 "CasiOak" chính hãng', N'Mua tại cửa hàng Casio chính hãng, còn thẻ bảo hành. Đeo ít, dây không nứt.', N'Đồng hồ Casio G-Shock GA-2100. Mua tại cửa hàng Casio chính hãng, còn thẻ bảo hành. Đeo ít, dây không nứt.', 1900000, 1, 0, N'Quận Lê Chân', N'Phường Lê Chân, Hải Phòng', N'Số 133 ngõ 21, Phường Lê Chân, Hải Phòng', N'0912345607', 1, 87, DATEADD(DAY, -10, DATEADD(HOUR, -19, @now)), DATEADD(DAY, -10, DATEADD(HOUR, -18, @now)), NULL, DATEADD(DAY, 20, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (20, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 9, 20, 15, 4, 18, NULL, N'Nike Air Force 1 ''07 trắng size 42, mang 3 lần', N'Mua nhầm size nên bán lại, hàng chính hãng có bill. Đế còn mới, không ố vàng.', N'Giày Nike Air Force 1 ''07 trắng size 42. Mua nhầm size nên bán lại, hàng chính hãng có bill. Đế còn mới, không ố vàng.', 1200000, 0, 1, N'Quận Lê Chân', N'Phường Lê Chân, Hải Phòng', N'Số 140 ngõ 22, Phường Lê Chân, Hải Phòng', N'0912345607', 1, 66, DATEADD(DAY, -9, DATEADD(HOUR, -20, @now)), DATEADD(DAY, -9, DATEADD(HOUR, -19, @now)), NULL, DATEADD(DAY, 21, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (21, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 10, 21, 12, 6, 23, NULL, N'Tủ lạnh Panasonic Inverter 410 lít, tiết kiệm điện', N'Chuyển nhà nên thanh lý, tủ chạy êm, làm đá nhanh. Hỗ trợ vận chuyển nội thành Huế.', N'Tủ lạnh Panasonic Inverter 410L NR-BX410. Chuyển nhà nên thanh lý, tủ chạy êm, làm đá nhanh. Hỗ trợ vận chuyển nội thành Huế.', 7500000, 1, 0, N'Quận Thuận Hóa', N'Phường Thuận Hóa, Huế', N'Số 147 ngõ 23, Phường Thuận Hóa, Huế', N'0912345608', 1, 45, DATEADD(DAY, -40, DATEADD(HOUR, -21, @now)), DATEADD(DAY, -40, DATEADD(HOUR, -20, @now)), NULL, DATEADD(DAY, -10, @now), NULL, N'DaAn', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (22, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 5, 22, 11, 3, 15, NULL, N'Sofa da công nghiệp 3 chỗ màu nâu, dài 2m1', N'Sofa dùng 1 năm, da không bong tróc, đệm êm. Khách tự vận chuyển, có thể hỗ trợ tìm xe ba gác.', N'Sofa da 3 chỗ màu nâu. Sofa dùng 1 năm, da không bong tróc, đệm êm. Khách tự vận chuyển, có thể hỗ trợ tìm xe ba gác.', 4500000, 1, 0, N'Quận Sơn Trà', N'Phường Sơn Trà, Đà Nẵng', N'Số 154 ngõ 24, Phường Sơn Trà, Đà Nẵng', N'0912345603', 1, 39, DATEADD(DAY, -16, DATEADD(HOUR, -22, @now)), DATEADD(DAY, -16, DATEADD(HOUR, -21, @now)), NULL, DATEADD(DAY, 14, @now), NULL, N'DaDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (23, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 8, 23, 17, 5, 22, NULL, N'Bé mèo Anh lông ngắn xám xanh 3 tháng, đã tiêm 2 mũi', N'Bé ăn hạt tốt, đi vệ sinh đúng chỗ. Có sổ tiêm và tặng kèm cát, thức ăn. Chỉ nhận đặt cọc sau khi xem mèo.', N'Mèo Anh lông ngắn 3 tháng tuổi. Bé ăn hạt tốt, đi vệ sinh đúng chỗ. Có sổ tiêm và tặng kèm cát, thức ăn. Chỉ nhận đặt cọc sau khi xem mèo.', 3500000, 1, 0, N'Quận Bình Thủy', N'Phường Bình Thủy, Cần Thơ', N'Số 161 ngõ 25, Phường Bình Thủy, Cần Thơ', N'0912345606', 1, 0, DATEADD(HOUR, -23, @now), DATEADD(HOUR, -22, @now), NULL, NULL, NULL, N'ChoDuyet', NULL);
INSERT INTO [baiDang] ([idBaiDang], [maTin], [idNguoiDung], [idSanPham], [idDanhMuc], [idThanhPho], [idPhuongXa], [idDichVu], [tieuDe], [noiDung], [moTa], [gia], [coThuongLuong], [giaChotNhanh], [quanHuyen], [diaChi], [diaChiChiTiet], [soDienThoaiLienHe], [choPhepChat], [luotXem], [ngayDang], [ngayCapNhat], [ngayDayTin], [ngayHetHan], [lyDoTuChoi], [trangThai], [uuTien])
VALUES (24, N'CD' + RIGHT(N'00000' + CAST(NEXT VALUE FOR [dbo].[maTinSequence] AS nvarchar(5)), 5), 7, 24, 14, 2, 11, NULL, N'Áo khoác gió nam 2 lớp chống nước size L', N'Áo mặc vài lần, chống nước nhẹ, có mũ tháo rời. Phù hợp đi xe máy mùa mưa.', N'Áo khoác gió nam size L. Áo mặc vài lần, chống nước nhẹ, có mũ tháo rời. Phù hợp đi xe máy mùa mưa.', 250000, 1, 1, N'TP. Thủ Đức', N'Phường Thủ Đức, TP. Hồ Chí Minh', N'Số 168 ngõ 26, Phường Thủ Đức, TP. Hồ Chí Minh', N'0912345605', 1, 23, DATEADD(DAY, -4, DATEADD(HOUR, -24, @now)), DATEADD(DAY, -4, DATEADD(HOUR, -23, @now)), NULL, DATEADD(DAY, 26, @now), NULL, N'DaDuyet', NULL);
SET IDENTITY_INSERT [baiDang] OFF;

-- sanPham_thuocTinh
INSERT INTO [sanPham_thuocTinh] ([idSanPham], [idThuocTinh], [giaTri]) VALUES
    (1, 1, N'Như mới (99%)'),
    (1, 2, N'Bảo hành cửa hàng'),
    (1, 3, N'256GB'),
    (1, 4, N'Tím'),
    (1, 5, N'Quốc tế'),
    (1, 6, N'89'),
    (2, 1, N'Như mới (99%)'),
    (2, 2, N'Còn bảo hành hãng'),
    (2, 3, N'256GB'),
    (2, 4, N'Titan tự nhiên'),
    (2, 5, N'VN/A'),
    (2, 6, N'96'),
    (3, 1, N'Đã sử dụng (tốt)'),
    (3, 2, N'Hết bảo hành'),
    (3, 3, N'256GB'),
    (3, 4, N'Xanh'),
    (3, 6, N'85'),
    (4, 1, N'Đã sử dụng (tốt)'),
    (4, 3, N'256GB'),
    (4, 4, N'Tím'),
    (4, 6, N'90'),
    (5, 1, N'Như mới (99%)'),
    (5, 2, N'Còn bảo hành hãng'),
    (5, 3, N'256GB'),
    (5, 4, N'Đen'),
    (6, 1, N'Đã sử dụng (tốt)'),
    (6, 3, N'128GB'),
    (6, 4, N'Hồng'),
    (6, 5, N'VN/A'),
    (6, 6, N'87'),
    (7, 1, N'Như mới (99%)'),
    (7, 19, N'64GB'),
    (8, 1, N'Như mới (99%)'),
    (8, 2, N'Còn bảo hành hãng'),
    (8, 7, N'Apple M2'),
    (8, 8, N'8GB'),
    (8, 9, N'256GB SSD'),
    (8, 10, N'13.6 inch Liquid Retina'),
    (9, 1, N'Đã sử dụng (tốt)'),
    (9, 2, N'Bảo hành cửa hàng'),
    (9, 7, N'Intel Core i7-1250U'),
    (9, 8, N'16GB'),
    (9, 9, N'512GB SSD'),
    (9, 10, N'13.4 inch FHD+'),
    (10, 1, N'Đã sử dụng (tốt)'),
    (10, 7, N'Intel Core i5-1245U'),
    (10, 8, N'16GB'),
    (10, 9, N'512GB SSD'),
    (11, 1, N'Đã sử dụng (tốt)'),
    (11, 7, N'AMD Ryzen 7 6800H');
INSERT INTO [sanPham_thuocTinh] ([idSanPham], [idThuocTinh], [giaTri]) VALUES
    (11, 8, N'16GB'),
    (11, 9, N'512GB SSD'),
    (11, 10, N'15.6 inch 165Hz'),
    (12, 1, N'Như mới (99%)'),
    (12, 2, N'Còn bảo hành hãng'),
    (12, 18, N'Bluetooth + Có dây'),
    (13, 1, N'Đã sử dụng (tốt)'),
    (13, 18, N'Bluetooth'),
    (14, 1, N'Đã sử dụng (tốt)'),
    (14, 11, N'2022'),
    (14, 12, N'8000'),
    (14, 13, N'59 - TP.HCM'),
    (15, 1, N'Như mới (99%)'),
    (15, 2, N'Còn bảo hành hãng'),
    (15, 11, N'2023'),
    (15, 12, N'3500'),
    (15, 13, N'29 - Hà Nội'),
    (16, 1, N'Đã sử dụng (tốt)'),
    (16, 11, N'2021'),
    (16, 12, N'15000'),
    (16, 13, N'65 - Cần Thơ'),
    (17, 1, N'Đã sử dụng (tốt)'),
    (17, 14, N'2020'),
    (17, 15, N'45000'),
    (17, 16, N'Số tự động'),
    (18, 1, N'Đã sử dụng (tốt)'),
    (18, 20, N'M'),
    (19, 1, N'Như mới (99%)'),
    (19, 2, N'Còn bảo hành hãng'),
    (20, 1, N'Như mới (99%)'),
    (20, 17, N'42'),
    (21, 1, N'Đã sử dụng (tốt)'),
    (21, 21, N'410 lít'),
    (22, 1, N'Đã sử dụng (tốt)'),
    (24, 1, N'Như mới (99%)');

-- hinhAnhBaiDang
INSERT INTO [hinhAnhBaiDang] ([idBaiDang], [thuTu], [duongDan], [laVideo], [laAnhBia]) VALUES
    (1, 0, N'https://picsum.photos/seed/cdc-1-0/800/600', 0, 1),
    (1, 1, N'https://picsum.photos/seed/cdc-1-1/800/600', 0, 0),
    (1, 2, N'https://picsum.photos/seed/cdc-1-2/800/600', 0, 0),
    (2, 0, N'https://picsum.photos/seed/cdc-2-0/800/600', 0, 1),
    (2, 1, N'https://picsum.photos/seed/cdc-2-1/800/600', 0, 0),
    (2, 2, N'https://picsum.photos/seed/cdc-2-2/800/600', 0, 0),
    (2, 3, N'https://cdn.chodocu.vn/video/bai-dang-2.mp4', 1, 0),
    (3, 0, N'https://picsum.photos/seed/cdc-3-0/800/600', 0, 1),
    (3, 1, N'https://picsum.photos/seed/cdc-3-1/800/600', 0, 0),
    (4, 0, N'https://picsum.photos/seed/cdc-4-0/800/600', 0, 1),
    (4, 1, N'https://picsum.photos/seed/cdc-4-1/800/600', 0, 0),
    (5, 0, N'https://picsum.photos/seed/cdc-5-0/800/600', 0, 1),
    (5, 1, N'https://picsum.photos/seed/cdc-5-1/800/600', 0, 0),
    (6, 0, N'https://picsum.photos/seed/cdc-6-0/800/600', 0, 1),
    (6, 1, N'https://picsum.photos/seed/cdc-6-1/800/600', 0, 0),
    (7, 0, N'https://picsum.photos/seed/cdc-7-0/800/600', 0, 1),
    (7, 1, N'https://picsum.photos/seed/cdc-7-1/800/600', 0, 0),
    (8, 0, N'https://picsum.photos/seed/cdc-8-0/800/600', 0, 1),
    (8, 1, N'https://picsum.photos/seed/cdc-8-1/800/600', 0, 0),
    (8, 2, N'https://picsum.photos/seed/cdc-8-2/800/600', 0, 0),
    (9, 0, N'https://picsum.photos/seed/cdc-9-0/800/600', 0, 1),
    (9, 1, N'https://picsum.photos/seed/cdc-9-1/800/600', 0, 0),
    (10, 0, N'https://picsum.photos/seed/cdc-10-0/800/600', 0, 1),
    (11, 0, N'https://picsum.photos/seed/cdc-11-0/800/600', 0, 1),
    (11, 1, N'https://picsum.photos/seed/cdc-11-1/800/600', 0, 0),
    (12, 0, N'https://picsum.photos/seed/cdc-12-0/800/600', 0, 1),
    (12, 1, N'https://picsum.photos/seed/cdc-12-1/800/600', 0, 0),
    (13, 0, N'https://picsum.photos/seed/cdc-13-0/800/600', 0, 1),
    (14, 0, N'https://picsum.photos/seed/cdc-14-0/800/600', 0, 1),
    (14, 1, N'https://picsum.photos/seed/cdc-14-1/800/600', 0, 0),
    (14, 2, N'https://picsum.photos/seed/cdc-14-2/800/600', 0, 0),
    (15, 0, N'https://picsum.photos/seed/cdc-15-0/800/600', 0, 1),
    (15, 1, N'https://picsum.photos/seed/cdc-15-1/800/600', 0, 0),
    (15, 2, N'https://picsum.photos/seed/cdc-15-2/800/600', 0, 0),
    (15, 3, N'https://cdn.chodocu.vn/video/bai-dang-15.mp4', 1, 0),
    (16, 0, N'https://picsum.photos/seed/cdc-16-0/800/600', 0, 1),
    (16, 1, N'https://picsum.photos/seed/cdc-16-1/800/600', 0, 0),
    (17, 0, N'https://picsum.photos/seed/cdc-17-0/800/600', 0, 1),
    (17, 1, N'https://picsum.photos/seed/cdc-17-1/800/600', 0, 0),
    (17, 2, N'https://picsum.photos/seed/cdc-17-2/800/600', 0, 0),
    (18, 0, N'https://picsum.photos/seed/cdc-18-0/800/600', 0, 1),
    (18, 1, N'https://picsum.photos/seed/cdc-18-1/800/600', 0, 0),
    (19, 0, N'https://picsum.photos/seed/cdc-19-0/800/600', 0, 1),
    (19, 1, N'https://picsum.photos/seed/cdc-19-1/800/600', 0, 0),
    (20, 0, N'https://picsum.photos/seed/cdc-20-0/800/600', 0, 1),
    (20, 1, N'https://picsum.photos/seed/cdc-20-1/800/600', 0, 0),
    (21, 0, N'https://picsum.photos/seed/cdc-21-0/800/600', 0, 1),
    (22, 0, N'https://picsum.photos/seed/cdc-22-0/800/600', 0, 1),
    (22, 1, N'https://picsum.photos/seed/cdc-22-1/800/600', 0, 0),
    (23, 0, N'https://picsum.photos/seed/cdc-23-0/800/600', 0, 1);
INSERT INTO [hinhAnhBaiDang] ([idBaiDang], [thuTu], [duongDan], [laVideo], [laAnhBia]) VALUES
    (23, 1, N'https://picsum.photos/seed/cdc-23-1/800/600', 0, 0),
    (24, 0, N'https://picsum.photos/seed/cdc-24-0/800/600', 0, 1);

-- anhSanPham
SET IDENTITY_INSERT [anhSanPham] ON;
INSERT INTO [anhSanPham] ([idAnhSanPham], [idBaiDang], [url]) VALUES
    (1, 1, N'https://picsum.photos/seed/cdc-1-0/800/600'),
    (2, 2, N'https://picsum.photos/seed/cdc-2-0/800/600'),
    (3, 3, N'https://picsum.photos/seed/cdc-3-0/800/600'),
    (4, 4, N'https://picsum.photos/seed/cdc-4-0/800/600'),
    (5, 5, N'https://picsum.photos/seed/cdc-5-0/800/600'),
    (6, 6, N'https://picsum.photos/seed/cdc-6-0/800/600'),
    (7, 7, N'https://picsum.photos/seed/cdc-7-0/800/600'),
    (8, 8, N'https://picsum.photos/seed/cdc-8-0/800/600'),
    (9, 9, N'https://picsum.photos/seed/cdc-9-0/800/600'),
    (10, 10, N'https://picsum.photos/seed/cdc-10-0/800/600'),
    (11, 11, N'https://picsum.photos/seed/cdc-11-0/800/600'),
    (12, 12, N'https://picsum.photos/seed/cdc-12-0/800/600'),
    (13, 13, N'https://picsum.photos/seed/cdc-13-0/800/600'),
    (14, 14, N'https://picsum.photos/seed/cdc-14-0/800/600'),
    (15, 15, N'https://picsum.photos/seed/cdc-15-0/800/600'),
    (16, 16, N'https://picsum.photos/seed/cdc-16-0/800/600'),
    (17, 17, N'https://picsum.photos/seed/cdc-17-0/800/600'),
    (18, 18, N'https://picsum.photos/seed/cdc-18-0/800/600'),
    (19, 19, N'https://picsum.photos/seed/cdc-19-0/800/600'),
    (20, 20, N'https://picsum.photos/seed/cdc-20-0/800/600'),
    (21, 21, N'https://picsum.photos/seed/cdc-21-0/800/600'),
    (22, 22, N'https://picsum.photos/seed/cdc-22-0/800/600'),
    (23, 23, N'https://picsum.photos/seed/cdc-23-0/800/600'),
    (24, 24, N'https://picsum.photos/seed/cdc-24-0/800/600');
SET IDENTITY_INSERT [anhSanPham] OFF;

/* ---------- 7. Mua dịch vụ & thanh toán ---------- */
-- muaDichVu
SET IDENTITY_INSERT [muaDichVu] ON;
INSERT INTO [muaDichVu] ([idMuaDichVu], [idDichVu], [idNguoiDung], [ngayMua], [ngayHetHan], [trangThai]) VALUES
    (1, 1, 3, DATEADD(DAY, -3, @now), DATEADD(DAY, 4, @now), N'HoatDong'),
    (2, 2, 6, DATEADD(DAY, -10, @now), DATEADD(DAY, 20, @now), N'HoatDong'),
    (3, 1, 4, DATEADD(DAY, -40, @now), DATEADD(DAY, -33, @now), N'HetHan'),
    (4, 3, 8, @now, NULL, N'ChoThanhToan'),
    (5, 2, 5, DATEADD(DAY, -1, @now), NULL, N'ChoThanhToan'),
    (6, 1, 7, DATEADD(DAY, -20, @now), DATEADD(DAY, -13, @now), N'HetHan');
SET IDENTITY_INSERT [muaDichVu] OFF;

-- thanhToan
SET IDENTITY_INSERT [thanhToan] ON;
INSERT INTO [thanhToan] ([idThanhToan], [idMuaDichVu], [idPhuongThucTT], [maGiaoDichNgoai], [maGiaoDichCongTT], [maPhanHoiCongTT], [tongTien], [trangThai], [ngayTao], [ngayThanhToan]) VALUES
    (1, 1, 1, N'CDC2026111100001', N'14523678', N'00', 50000, N'ThanhCong', DATEADD(DAY, -3, DATEADD(HOUR, -1, @now)), DATEADD(DAY, -3, @now)),
    (2, 2, 2, N'CDC2026110400002', N'MOMO3312987', N'0', 120000, N'ThanhCong', DATEADD(DAY, -10, DATEADD(HOUR, -1, @now)), DATEADD(DAY, -10, @now)),
    (3, 3, 3, N'CDC2026100500003', N'ZP261005771', N'1', 50000, N'ThanhCong', DATEADD(DAY, -40, DATEADD(HOUR, -1, @now)), DATEADD(DAY, -40, @now)),
    (4, 4, 1, N'CDC2026111400004', NULL, NULL, 299000, N'ChoXuLy', DATEADD(HOUR, -1, @now), NULL),
    (5, 5, 1, N'CDC2026111300005', N'14529981', N'24', 120000, N'ThatBai', DATEADD(DAY, -1, DATEADD(HOUR, -1, @now)), NULL),
    (6, 6, 2, N'CDC2026102500006', N'MOMO3290012', N'1006', 50000, N'ThatBai', DATEADD(DAY, -20, DATEADD(HOUR, -1, @now)), NULL),
    (7, 6, 1, N'CDC2026102500007', N'14498230', N'00', 50000, N'ThanhCong', DATEADD(DAY, -20, DATEADD(HOUR, -1, @now)), DATEADD(DAY, -20, @now));
SET IDENTITY_INSERT [thanhToan] OFF;

/* ---------- 8. Tin nhắn ---------- */
-- hoiThoai
SET IDENTITY_INSERT [hoiThoai] ON;
INSERT INTO [hoiThoai] ([idHoiThoai], [idNguoiDung1], [idNguoiDung2], [ngayTao], [tinNhanCuoi]) VALUES
    (1, 3, 4, DATEADD(DAY, -1, @now), DATEADD(DAY, -1, DATEADD(HOUR, 3, @now))),
    (2, 5, 7, DATEADD(DAY, -5, @now), DATEADD(DAY, -5, DATEADD(HOUR, 3, @now))),
    (3, 6, 8, DATEADD(DAY, -2, @now), DATEADD(DAY, -2, DATEADD(HOUR, 4, @now))),
    (4, 3, 9, DATEADD(DAY, -1, @now), DATEADD(DAY, -1, DATEADD(HOUR, 5, @now)));
SET IDENTITY_INSERT [hoiThoai] OFF;

-- tinNhan
SET IDENTITY_INSERT [tinNhan] ON;
INSERT INTO [tinNhan] ([idTinNhan], [idHoiThoai], [idNguoiGui], [noiDung], [daXem], [ngayTao]) VALUES
    (1, 1, 4, N'Chào anh, iPhone 14 Pro còn không ạ?', 1, DATEADD(DAY, -1, @now)),
    (2, 1, 3, N'Còn em nhé, máy đẹp, em qua cửa hàng xem trực tiếp được.', 1, DATEADD(DAY, -1, DATEADD(HOUR, 1, @now))),
    (3, 1, 4, N'17 triệu được không anh? Em lấy luôn trong tuần.', 1, DATEADD(DAY, -1, DATEADD(HOUR, 2, @now))),
    (4, 1, 3, N'Anh để 17,2 triệu, tặng thêm củ sạc 20W nhé.', 0, DATEADD(DAY, -1, DATEADD(HOUR, 3, @now))),
    (5, 2, 7, N'Chị ơi iPad Air 5 còn bảo hành không ạ?', 1, DATEADD(DAY, -5, @now)),
    (6, 2, 5, N'Hết bảo hành hãng rồi em, nhưng chị bao test 3 ngày.', 1, DATEADD(DAY, -5, DATEADD(HOUR, 2, @now))),
    (7, 2, 7, N'Dạ vậy cuối tuần em qua Hải Châu xem máy nhé.', 1, DATEADD(DAY, -5, DATEADD(HOUR, 3, @now))),
    (8, 3, 8, N'MacBook Air M2 có trả góp không anh?', 1, DATEADD(DAY, -2, @now)),
    (9, 3, 6, N'Có em, trả góp 0% qua thẻ tín dụng 6 tháng.', 1, DATEADD(DAY, -2, DATEADD(HOUR, 1, @now))),
    (10, 3, 8, N'Ok anh, em đặt cọc trước 1 triệu được không?', 0, DATEADD(DAY, -2, DATEADD(HOUR, 4, @now))),
    (11, 4, 9, N'SH 160i còn không anh, biển số đẹp không ạ?', 1, DATEADD(DAY, -1, @now)),
    (12, 4, 3, N'Còn em, biển 29 số ngẫu nhiên thôi. Xe đi lướt 3.500km.', 0, DATEADD(DAY, -1, DATEADD(HOUR, 5, @now)));
SET IDENTITY_INSERT [tinNhan] OFF;

/* ---------- 9. Thông báo, yêu thích, báo cáo, lịch sử tìm kiếm, banner ---------- */
-- thongBao
SET IDENTITY_INSERT [thongBao] ON;
INSERT INTO [thongBao] ([idThongBao], [idNguoiDung], [tieuDe], [noiDung], [ngayTao], [trangThai]) VALUES
    (1, 3, N'Bài đăng đã được duyệt', N'Bài đăng "iPhone 14 Pro 256GB Tím, pin 89%, máy zin đẹp 99%" đã được duyệt và hiển thị.', DATEADD(DAY, -2, DATEADD(HOUR, -1, @now)), N'DaDoc'),
    (2, 3, N'Thanh toán thành công', N'Bạn đã mua Gói Tuần (50.000đ). Gói có hiệu lực 7 ngày.', DATEADD(DAY, -3, DATEADD(HOUR, -2, @now)), N'DaDoc'),
    (3, 3, N'Bạn có tin nhắn mới', N'Anh để 17,2 triệu, tặng thêm củ sạc 20W nhé.', DATEADD(DAY, -1, DATEADD(HOUR, -3, @now)), N'ChuaDoc'),
    (4, 4, N'Bạn có tin nhắn mới', N'Anh để 17,2 triệu, tặng thêm củ sạc 20W nhé.', DATEADD(DAY, -1, DATEADD(HOUR, -4, @now)), N'ChuaDoc'),
    (5, 6, N'Bài đăng bị từ chối', N'Bài đăng "ThinkPad X1 Carbon Gen 10 i5 16GB/512GB" bị từ chối: Ảnh minh họa lấy từ Internet.', DATEADD(DAY, -4, DATEADD(HOUR, -5, @now)), N'ChuaDoc'),
    (6, 6, N'Bài đăng của bạn có lượt thích mới', N'Bài đăng "MacBook Air M2 8GB/256GB Midnight, sạc 52 lần" vừa được một người dùng yêu thích.', DATEADD(DAY, -1, DATEADD(HOUR, -6, @now)), N'ChuaDoc'),
    (7, 6, N'Bạn có tin nhắn mới', N'Ok anh, em đặt cọc trước 1 triệu được không?', DATEADD(DAY, -2, DATEADD(HOUR, -7, @now)), N'ChuaDoc'),
    (8, 4, N'Gói dịch vụ đã hết hạn', N'Gói Tuần của bạn đã hết hạn. Gia hạn để tiếp tục đẩy tin.', DATEADD(DAY, -33, DATEADD(HOUR, -8, @now)), N'DaDoc'),
    (9, 5, N'Thanh toán thất bại', N'Giao dịch mua Gói Tháng chưa thành công. Vui lòng thử lại.', DATEADD(DAY, -1, DATEADD(HOUR, -9, @now)), N'ChuaDoc'),
    (10, 8, N'Bài đăng đang chờ duyệt', N'Bài đăng "Yamaha Exciter 155 VVA 2021 xanh GP, máy zin" đang chờ kiểm duyệt.', DATEADD(HOUR, -10, @now), N'ChuaDoc'),
    (11, 10, N'Tài khoản bị khóa', N'Tài khoản của bạn bị khóa do vi phạm quy định đăng tin. Liên hệ hỗ trợ để biết thêm chi tiết.', DATEADD(DAY, -2, DATEADD(HOUR, -11, @now)), N'ChuaDoc'),
    (12, 9, N'Chào mừng đến Chợ Đồ Cũ', N'Cảm ơn bạn đã đăng ký. Hãy cập nhật số điện thoại và địa chỉ để mua bán thuận tiện hơn.', DATEADD(DAY, -30, DATEADD(HOUR, -12, @now)), N'DaDoc');
SET IDENTITY_INSERT [thongBao] OFF;

-- yeuThich
SET IDENTITY_INSERT [yeuThich] ON;
INSERT INTO [yeuThich] ([idYeuThich], [idNguoiDung], [idBaiDang], [ngayTao]) VALUES
    (1, 4, 1, DATEADD(DAY, -1, DATEADD(HOUR, -1, @now))),
    (2, 4, 2, DATEADD(DAY, -1, DATEADD(HOUR, -2, @now))),
    (3, 5, 8, DATEADD(DAY, -2, DATEADD(HOUR, -3, @now))),
    (4, 7, 1, DATEADD(DAY, -1, DATEADD(HOUR, -4, @now))),
    (5, 8, 8, DATEADD(DAY, -2, DATEADD(HOUR, -5, @now))),
    (6, 9, 15, DATEADD(DAY, -1, DATEADD(HOUR, -6, @now))),
    (7, 3, 17, DATEADD(DAY, -6, DATEADD(HOUR, -7, @now))),
    (8, 6, 3, DATEADD(DAY, -4, DATEADD(HOUR, -8, @now))),
    (9, 7, 12, DATEADD(DAY, -3, DATEADD(HOUR, -9, @now))),
    (10, 5, 14, DATEADD(DAY, -5, DATEADD(HOUR, -10, @now))),
    (11, 8, 9, DATEADD(DAY, -8, DATEADD(HOUR, -11, @now))),
    (12, 9, 1, DATEADD(HOUR, -12, @now));
SET IDENTITY_INSERT [yeuThich] OFF;

-- baoCao
SET IDENTITY_INSERT [baoCao] ON;
INSERT INTO [baoCao] ([idBaoCao], [idNguoiDung], [idBaiDang], [noiDung], [ngayTao], [trangThai]) VALUES
    (1, 5, 23, N'Người bán yêu cầu đặt cọc trước khi xem mèo, nghi lừa đảo.', DATEADD(HOUR, -1, @now), N'ChoXuLy'),
    (2, 7, 16, N'Giá đăng thấp bất thường so với thị trường, nghi tin ảo.', DATEADD(HOUR, -2, @now), N'ChoXuLy'),
    (3, 4, 10, N'Ảnh sản phẩm lấy trên mạng, không phải ảnh thật.', DATEADD(DAY, -4, DATEADD(HOUR, -3, @now)), N'DaXuLy'),
    (4, 8, 20, N'Nghi giày fake.', DATEADD(DAY, -6, DATEADD(HOUR, -4, @now)), N'DaXuLy');
SET IDENTITY_INSERT [baoCao] OFF;

-- lichSuTimKiem
SET IDENTITY_INSERT [lichSuTimKiem] ON;
INSERT INTO [lichSuTimKiem] ([idLichSu], [idNguoiDung], [tuKhoa], [ngayTao]) VALUES
    (1, 4, N'iphone 14 pro', DATEADD(DAY, -2, DATEADD(HOUR, -1, @now))),
    (2, 4, N'iphone 15 pro max', DATEADD(DAY, -1, DATEADD(HOUR, -2, @now))),
    (3, 5, N'macbook air m2', DATEADD(DAY, -3, DATEADD(HOUR, -3, @now))),
    (4, 7, N'ipad air', DATEADD(DAY, -6, DATEADD(HOUR, -4, @now))),
    (5, 8, N'laptop gaming', DATEADD(DAY, -12, DATEADD(HOUR, -5, @now))),
    (6, 8, N'macbook', DATEADD(DAY, -2, DATEADD(HOUR, -6, @now))),
    (7, 9, N'honda sh', DATEADD(DAY, -1, DATEADD(HOUR, -7, @now))),
    (8, 3, N'vios 2020', DATEADD(DAY, -7, DATEADD(HOUR, -8, @now))),
    (9, 6, N'galaxy s23 ultra', DATEADD(DAY, -5, DATEADD(HOUR, -9, @now))),
    (10, 9, N'giày nike', DATEADD(DAY, -9, DATEADD(HOUR, -10, @now)));
SET IDENTITY_INSERT [lichSuTimKiem] OFF;

-- banner
SET IDENTITY_INSERT [banner] ON;
INSERT INTO [banner] ([idBanner], [hinhAnh], [viTri], [trangThai], [ngaySua]) VALUES
    (1, N'https://picsum.photos/seed/cdc-banner-1/1200/400', N'TrangChu', N'HoatDong', DATEADD(DAY, -30, @now)),
    (2, N'https://picsum.photos/seed/cdc-banner-2/1200/400', N'TrangChu', N'HoatDong', DATEADD(DAY, -20, @now)),
    (3, N'https://picsum.photos/seed/cdc-banner-3/600/300', N'TrangChuPhu', N'HoatDong', DATEADD(DAY, -15, @now)),
    (4, N'https://picsum.photos/seed/cdc-banner-4/1200/300', N'DanhMuc', N'HoatDong', DATEADD(DAY, -10, @now)),
    (5, N'https://picsum.photos/seed/cdc-banner-5/1200/400', N'TrangChu', N'NgungHoatDong', DATEADD(DAY, -60, @now));
SET IDENTITY_INSERT [banner] OFF;

COMMIT TRANSACTION;

/* ---------- Tổng kết ---------- */
SELECT N'vaiTro' AS [bang], COUNT(*) AS [soDong] FROM [vaiTro]
UNION ALL SELECT N'quyenVaiTro', COUNT(*) FROM [quyenVaiTro]
UNION ALL SELECT N'nguoiDung', COUNT(*) FROM [nguoiDung]
UNION ALL SELECT N'nguoiDung_vaiTro', COUNT(*) FROM [nguoiDung_vaiTro]
UNION ALL SELECT N'dangNhapNgoai', COUNT(*) FROM [dangNhapNgoai]
UNION ALL SELECT N'thuocTinhNguoiDung', COUNT(*) FROM [thuocTinhNguoiDung]
UNION ALL SELECT N'thanhPho', COUNT(*) FROM [thanhPho]
UNION ALL SELECT N'phuongXa', COUNT(*) FROM [phuongXa]
UNION ALL SELECT N'danhMuc', COUNT(*) FROM [danhMuc]
UNION ALL SELECT N'hang', COUNT(*) FROM [hang]
UNION ALL SELECT N'dongSanPham', COUNT(*) FROM [dongSanPham]
UNION ALL SELECT N'dongCuThe', COUNT(*) FROM [dongCuThe]
UNION ALL SELECT N'thuocTinhSanPham', COUNT(*) FROM [thuocTinhSanPham]
UNION ALL SELECT N'dichVu', COUNT(*) FROM [dichVu]
UNION ALL SELECT N'phuongThucThanhToan', COUNT(*) FROM [phuongThucThanhToan]
UNION ALL SELECT N'sanPham', COUNT(*) FROM [sanPham]
UNION ALL SELECT N'sanPham_thuocTinh', COUNT(*) FROM [sanPham_thuocTinh]
UNION ALL SELECT N'baiDang', COUNT(*) FROM [baiDang]
UNION ALL SELECT N'hinhAnhBaiDang', COUNT(*) FROM [hinhAnhBaiDang]
UNION ALL SELECT N'anhSanPham', COUNT(*) FROM [anhSanPham]
UNION ALL SELECT N'muaDichVu', COUNT(*) FROM [muaDichVu]
UNION ALL SELECT N'thanhToan', COUNT(*) FROM [thanhToan]
UNION ALL SELECT N'hoiThoai', COUNT(*) FROM [hoiThoai]
UNION ALL SELECT N'tinNhan', COUNT(*) FROM [tinNhan]
UNION ALL SELECT N'thongBao', COUNT(*) FROM [thongBao]
UNION ALL SELECT N'yeuThich', COUNT(*) FROM [yeuThich]
UNION ALL SELECT N'baoCao', COUNT(*) FROM [baoCao]
UNION ALL SELECT N'lichSuTimKiem', COUNT(*) FROM [lichSuTimKiem]
UNION ALL SELECT N'banner', COUNT(*) FROM [banner];
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
