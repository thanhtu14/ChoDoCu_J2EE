import client from "./client";
import type { DichVu, MuaDichVuResponse } from "../types";

export interface RevenueComparison { doanhThu: number; doanhThuKyTruoc: number; thayDoiPhanTram: number }
export interface AverageOrderComparison { giaTriTrungBinh: number; giaTriTrungBinhKyTruoc: number; thayDoiPhanTram: number; soDon: number; soDonKyTruoc: number }
export interface ServiceBuyerStats { soNguoiMua: number; tongNguoiDung: number; tyLePhanTram: number }
export interface MonthlyServiceRevenue { nam: number; thang: number; doanhThu: number; luotMua: number; goiBanChay: string; tangTruongPhanTram: number; tyTrongPhanTram: number }
export interface ServiceRevenueTable { nam: number; cacThang: MonthlyServiceRevenue[]; tongDoanhThu: number; tongLuotMua: number }

export const dichVuApi = {
  danhSach: () => client.get<DichVu[]>("/dich-vu").then((r) => r.data),
  danhSachQuanTri: () => client.get<DichVu[]>("/dich-vu/quan-tri").then((r) => r.data),
  tongLuotMuaQuanTri: () => client.get<number>("/dich-vu/quan-tri/thong-ke/luot-mua").then((r) => r.data),
  goiUaChuongQuanTri: () => client.get<{ mostPopularService: string; purchasesByService: Record<number, number> }>("/dich-vu/quan-tri/thong-ke/goi-ua-chuong").then((r) => r.data),
  doanhThuNamQuanTri: (nam: number) => client.get<RevenueComparison>("/dich-vu/quan-tri/thong-ke/doanh-thu/tong", { params: { nam } }).then((r) => r.data),
  doanhThuThangQuanTri: (thang: string) => client.get<RevenueComparison>("/dich-vu/quan-tri/thong-ke/doanh-thu/theo-thang", { params: { thang } }).then((r) => r.data),
  giaTriDonTrungBinhQuanTri: (thang: string) => client.get<AverageOrderComparison>("/dich-vu/quan-tri/thong-ke/doanh-thu/gia-tri-trung-binh", { params: { thang } }).then((r) => r.data),
  nguoiDungDangKyGoiQuanTri: () => client.get<ServiceBuyerStats>("/dich-vu/quan-tri/thong-ke/doanh-thu/nguoi-dung").then((r) => r.data),
  bangDoanhThuQuanTri: (nam: number, idDichVu?: number) => client.get<ServiceRevenueTable>("/dich-vu/quan-tri/thong-ke/doanh-thu/bang", { params: { nam, idDichVu } }).then((r) => r.data),
  tao: (request: Omit<DichVu, "id" | "ngayTao" | "trangThai">) => client.post<DichVu>("/dich-vu", request).then((r) => r.data),
  capNhat: (id: number, request: Omit<DichVu, "id" | "ngayTao" | "trangThai">) => client.put<DichVu>(`/dich-vu/${id}`, request).then((r) => r.data),
  doiTrangThai: (id: number) => client.delete(`/dich-vu/${id}`).then(() => undefined),
  mua: (idDichVu: number, providerCode: string) =>
    client.post<MuaDichVuResponse>("/thanh-toan/mua-dich-vu", { idDichVu, providerCode }).then((r) => r.data),
  tiepTuc: (idThanhToan: number) =>
    client.post<MuaDichVuResponse>(`/thanh-toan/${idThanhToan}/tiep-tuc`).then((r) => r.data),
  batDauTiepTuc: (idThanhToan: number) =>
    client.post<MuaDichVuResponse>(`/thanh-toan/${idThanhToan}/bat-dau-tiep-tuc`).then((r) => r.data),
  trangThai: (idThanhToan: number) =>
    client.get<MuaDichVuResponse>(`/thanh-toan/${idThanhToan}/trang-thai`).then((r) => r.data),
  dangCho: () => client.get<MuaDichVuResponse[]>("/thanh-toan/dang-cho").then((r) => r.data),
  lichSu: () => client.get<MuaDichVuResponse[]>("/thanh-toan/lich-su").then((r) => r.data),
  huy: (idThanhToan: number) => client.delete(`/thanh-toan/${idThanhToan}`).then(() => undefined),
};
