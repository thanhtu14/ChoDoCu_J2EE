import client from "./client";

export interface AdminSuccessfulStats {
  soGiaoDich: number;
  tongDoanhThu: number;
  thayDoiDoanhThuPhanTram: number;
}

export interface AdminPendingStats {
  soGiaoDich: number;
  tongTienDangCho: number;
}

export interface AdminFailureStats {
  soGiaoDichThatBai: number;
  tongGiaoDich: number;
  tyLeThatBaiPhanTram: number;
  coDuLieuHoanTien: boolean;
}

export interface AdminPopularPaymentMethod {
  tenCong: string;
  soGiaoDich: number;
  tongGiaoDich: number;
  tyTrongPhanTram: number;
}

export interface AdminPaymentRecord {
  idThanhToan: number;
  idMuaDichVu: number;
  maGiaoDichNgoai: string | null;
  maGiaoDichCongTT: string | null;
  maPhanHoiCongTT: string | null;
  idNguoiDung: number;
  hoTenNguoiDung: string;
  soDienThoai: string | null;
  email: string | null;
  idDichVu: number;
  tenDichVu: string;
  tongTien: number;
  tenPhuongThuc: string;
  ngayTao: string;
  ngayThanhToan: string | null;
  ngayHetHanThanhToan: string | null;
  trangThai: "ThanhCong" | "ChoXuLy" | "ThatBai";
  trangThaiMuaDichVu: string;
}

export const thanhToanAdminApi = {
  giaoDichThanhCong: () => client.get<AdminSuccessfulStats>("/thanh-toan/quan-tri/thong-ke/thanh-cong").then((response) => response.data),
  giaoDichDangCho: () => client.get<AdminPendingStats>("/thanh-toan/quan-tri/thong-ke/dang-cho").then((response) => response.data),
  giaoDichThatBaiHoanTien: () => client.get<AdminFailureStats>("/thanh-toan/quan-tri/thong-ke/that-bai-hoan-tien").then((response) => response.data),
  congThanhToanPhoBien: () => client.get<AdminPopularPaymentMethod>("/thanh-toan/quan-tri/thong-ke/cong-pho-bien").then((response) => response.data),
  danhSachQuanTri: () => client.get<AdminPaymentRecord[]>("/thanh-toan/quan-tri/giao-dich").then((response) => response.data),
};
