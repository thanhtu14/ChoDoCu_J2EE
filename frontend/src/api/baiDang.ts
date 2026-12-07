import client from "./client";
import type { BaiDang, PagedResult, TaoBaiDangRequest, TimBaiDangParams, TrangThaiBaiDang } from "../types";

export interface AdminBaiDangItem {
  id: number;
  maTin: string;
  tieuDe: string;
  tenDanhMuc: string;
  tenNguoiDang: string;
  soDienThoaiLienHe: string;
  giaTien: number;
  diaChi: string;
  ngayDang: string;
  trangThai: TrangThaiBaiDang;
  anhDaiDien: string | null;
  noiDung: string;
  moTa: string;
  idDanhMuc: number;
  idThanhPho: number;
}

export interface AdminBaiDangStats { total: number; pending: number; approved: number; rejected: number; hidden: number }

export const baiDangApi = {
  tim: (params: TimBaiDangParams) => client.get<PagedResult<BaiDang>>("/bai-dang", { params }).then((r) => r.data),
  /** Gợi ý tiêu đề khi đang gõ (cần ít nhất 2 ký tự). */
  goiY: (q: string, signal?: AbortSignal) =>
    client.get<string[]>("/bai-dang/goi-y", { params: { q }, signal }).then((r) => r.data),
  noiBat: (soLuong = 12) => client.get<BaiDang[]>("/bai-dang/noi-bat", { params: { soLuong } }).then((r) => r.data),
  chiTiet: (id: number) => client.get<BaiDang>(`/bai-dang/${id}`).then((r) => r.data),
  tao: (data: TaoBaiDangRequest) => client.post<BaiDang>("/bai-dang", data).then((r) => r.data),
  duyet: (id: number) => client.put(`/bai-dang/${id}/duyet`).then(() => undefined),
  /** Tin của người đang đăng nhập, mọi trạng thái. */
  cuaToi: (page = 1, pageSize = 100) =>
    client.get<PagedResult<BaiDang>>("/bai-dang/cua-toi", { params: { page, pageSize } }).then((r) => r.data),
  /** Ẩn tin khỏi trang công khai / hiện lại. */
  /** Đẩy tin đã duyệt của mình lên đầu, trừ 1 lượt đẩy. */
  dayTin: (id: number) => client.put(`/bai-dang/${id}/day-tin`).then(() => undefined),
  an: (id: number) => client.put(`/bai-dang/${id}/an`).then(() => undefined),
  hien: (id: number) => client.put(`/bai-dang/${id}/hien`).then(() => undefined),
  tuChoi: (id: number) => client.put(`/bai-dang/${id}/tu-choi`).then(() => undefined),
  /** Danh sách quản trị có lọc trạng thái/danh mục/tỉnh, tìm kiếm và phân trang. */
  adminDanhSach: (params: { trangThai?: string; idDanhMuc?: number; idThanhPho?: number; tuKhoa?: string; sapXep: string; page: number; pageSize: number }) =>
    client.get<PagedResult<AdminBaiDangItem>>("/bai-dang/quan-tri", { params }).then((r) => r.data),
  /** Thống kê tổng hợp theo trạng thái, tách riêng khỏi API danh sách. */
  adminThongKe: () => client.get<AdminBaiDangStats>("/bai-dang/quan-tri/thong-ke").then((r) => r.data),
  /** Chi tiết quản trị truy xuất được cả bài chờ duyệt, từ chối và ẩn. */
  adminChiTiet: (id: number) => client.get<AdminBaiDangItem>(`/bai-dang/quan-tri/${id}`).then((r) => r.data),
  adminCapNhatTrangThai: (id: number, trangThai: TrangThaiBaiDang) =>
    client.put<AdminBaiDangItem>(`/bai-dang/quan-tri/${id}/trang-thai`, { trangThai }).then((r) => r.data),
  adminCapNhatHangLoat: (ids: number[], trangThaiMoi: "DaDuyet" | "TuChoi") =>
    client.put<{ updatedCount: number }>("/bai-dang/quan-tri/trang-thai-hang-loat", { ids, trangThaiMoi }).then((r) => r.data),
};
