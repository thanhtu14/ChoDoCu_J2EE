// Các kiểu dưới đây khớp 1-1 với DTO trong ChoDoCu.Application (ASP.NET trả JSON camelCase).

export type Role = "Admin" | "Moderator" | "User";

export interface AuthResponse {
  token: string;
  idNguoiDung: number;
  hoTen: string;
  role: string;
  roles?: string[];
  permissions?: string[];
}
export interface DangNhapRequest {
  email: string;
  matKhau: string;
}
export interface DangKyRequest {
  hoTen: string;
  email: string;
  soDienThoai: string;
  matKhau: string;
  ngaySinh: string; // yyyy-MM-dd
  gioiTinh: "Nam" | "Nữ" | "Khác";
}

export interface DoiMatKhauRequest {
  matKhauCu: string;
  matKhauMoi: string;
  xacNhanMatKhau: string;
}

export interface HoSoNguoiDung {
  id: number;
  hoTen: string;
  email: string;
  soDienThoai: string | null;
  ngaySinh: string | null; // yyyy-MM-dd
  gioiTinh: string | null; // "Nam" | "Nữ" | "Khác" hoặc giá trị khác do BE trả (vd. chưa xác định)
  tenGianHang?: string | null;
  idThanhPho?: number | null;
  idPhuongXa?: number | null;
  diaChiChiTiet?: string | null; // số nhà, đường
  gioiThieu?: string | null;
  soDienThoaiDaXacThuc?: boolean;
  cccdDaMa?: string | null; // đã che bớt, ví dụ 079095******
  /** Số lượt đăng tin còn lại (mỗi tin đăng trừ 1 lượt; mua gói dịch vụ để cộng thêm). */
  luotDang?: number;
  /** Số lượt đẩy tin còn lại. */
  luotDay?: number;
}
export type CapNhatHoSoRequest = Pick<HoSoNguoiDung, "hoTen" | "soDienThoai" | "ngaySinh"> &
  Partial<Pick<HoSoNguoiDung, "gioiTinh" | "tenGianHang" | "idThanhPho" | "idPhuongXa" | "diaChiChiTiet" | "gioiThieu">>;
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface NguoiDungListItem {
  id: number;
  hoTen: string;
  email: string;
  soDienThoai: string | null;
  roles: string[];
  luotDang: number;
  ngayTao: string;
  trangThai: string;
  khoaDen: string | null;
}

export interface QuyenItem {
  ma: string;
  nhom: string;
  ten?: string;
  moTa?: string;
}

export interface VaiTroItem {
  id: number;
  maVaiTro: string;
  ten: string;
  quyen: string[];
  soNguoiDung: number;
  laHeThong: boolean;
}

export interface PhanQuyenNguoiDung {
  id: number;
  hoTen: string;
  email: string;
  vaiTro: string[];
}

// ---- Bài đăng ----
export type TrangThaiBaiDang = "ChoDuyet" | "DaDuyet" | "TuChoi" | "DaAn";

export interface BaiDang {
  id: number;
  tieuDe: string;
  noiDung: string;
  tenSanPham: string;
  giaTien: number;
  diaChi: string;
  diaChiChiTiet: string;
  ngayDang: string;
  trangThai: TrangThaiBaiDang;
  idNguoiDung: number;
  tenNguoiDang: string;
  tenDanhMuc: string;
  tenThanhPho: string;
  anhs: string[];
  maTin?: string;
  tenPhuongXa?: string | null;
  luotXem?: number;
  coThuongLuong?: boolean;
  /** Tin đang được đẩy (ưu tiên hiển thị). */
  dangDay?: boolean;
}
export interface TaoBaiDangRequest {
  tieuDe: string;
  noiDung: string;
  tenSanPham: string;
  giaTien: number;
  moTa: string;
  idDanhMuc: number;
  idThanhPho: number;
  idPhuongXa: number | null;
  diaChi: string;
  diaChiChiTiet: string;
  urlAnhs: string[];
  /** Giá trị các thuộc tính sản phẩm theo danh mục (BE kiểm tra bắt buộc / kiểu / lựa chọn). */
  thuocTinhs: { idThuocTinh: number; giaTri: string }[];
}
/** Thuộc tính sản phẩm của danh mục (BE: GET /api/danh-muc/{id}/thuoc-tinh). */
export interface ThuocTinhSanPham {
  id: number;
  tenThuocTinh: string;
  kieuDuLieu: "Text" | "Number" | "Select" | "Boolean";
  luaChon: string[];
  batBuoc: boolean;
  thuTu: number;
  idThuocTinhCha: number | null;
}
/** Kiểu sắp xếp kết quả tìm kiếm (BE: GET /api/bai-dang?sapXep=...). "phuHop" chỉ có tác dụng khi có từ khoá. */
export type SapXepBaiDang = "uuTien" | "phuHop" | "moiNhat" | "cuNhat" | "giaTang" | "giaGiam" | "xemNhieu";

export interface TimBaiDangParams {
  /** Không phân biệt hoa/thường và dấu; nhiều từ thì mỗi từ đều phải khớp. */
  tuKhoa?: string;
  /** Gồm cả danh mục con. */
  idDanhMuc?: number;
  idThanhPho?: number;
  idPhuongXa?: number;
  giaTu?: number;
  giaDen?: number;
  /** Chỉ tin đăng trong N ngày gần đây. */
  trongNgay?: number;
  coThuongLuong?: boolean;
  sapXep?: SapXepBaiDang;
  page?: number;
  pageSize?: number;
}

// ---- Danh mục / địa chỉ ----
export interface DanhMuc {
  id: number;
  idDanhMucCha: number | null;
  tenDanhMuc: string;
  anhDanhMuc: string | null;
  trangThai: string;
  danhMucCons: DanhMuc[];
}
export interface ThanhPho {
  id: number;
  tenThanhPho: string;
}
export interface PhuongXa {
  id: number;
  idThanhPho: number;
  tenPhuongXa: string;
}

// ---- Tương tác ----
export interface YeuThich {
  id: number;
  idBaiDang: number;
  tieuDe: string;
  giaTien: number;
  anhDaiDien: string | null;
  ngayTao: string;
}
export interface ThongBao {
  id: number;
  tieuDe: string;
  noiDung: string | null;
  ngayTao: string;
  trangThai: string; // "ChuaDoc" | "DaDoc"
}
export interface BaoCao {
  id: number;
  idBaiDang: number;
  tieuDeBaiDang: string;
  idNguoiDung: number;
  tenNguoiBaoCao: string;
  noiDung: string | null;
  ngayTao: string;
  trangThai: string;
}
export interface HoiThoai {
  id: number;
  idNguoiDungKia: number;
  tenNguoiDungKia: string;
  anhNguoiDungKia: string | null;
  tinNhanCuoi: string | null;
  /** Thời điểm tin cuối (ISO), null nếu chưa có tin. */
  thoiGianCuoi: string | null;
  /** Người gửi tin cuối, null nếu chưa có tin. */
  idNguoiGuiCuoi: number | null;
  /** Tin cuối đã được người nhận xem chưa. */
  daXemCuoi: boolean;
}
export interface TinNhan {
  id: number;
  idHoiThoai: number;
  idNguoiGui: number;
  noiDung: string;
  daXem: boolean;
  ngayTao: string;
}
export interface LichSuTimKiem {
  tuKhoa: string;
  ngayTao: string;
}
export interface TuKhoaPhoBien {
  tuKhoa: string;
  soLan: number;
}

// ---- Banner / dịch vụ / thanh toán ----
export interface Banner {
  id: number;
  hinhAnh: string | null;
  viTri: string | null;
  ngaySua: string | null;
}
export interface DichVu {
  id: number;
  tenDichVu: string;
  gia: number;
  thoiGianDichVu: number;
  luotDay: number;
  luotDang: number;
  ngayTao: string;
  trangThai: string;
}
export interface MuaDichVuResponse {
  idMuaDichVu: number;
  idThanhToan: number;
  idNguoiDung: number;
  idDichVu: number;
  tenDichVu: string;
  tongTien: number;
  trangThai: string;
  ngayMua: string;
  ngayHetHanThanhToan: string | null;
  providerCode: string;
  paymentUrl: string | null;
  trangThaiMuaDichVu: string;
}
