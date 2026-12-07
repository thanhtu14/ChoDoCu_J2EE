import client from "./client";
import type { NguoiDungListItem, PhanQuyenNguoiDung, QuyenItem, VaiTroItem } from "../types";

export const adminDashboardApi = {
  posts: (range: { from: string; to: string }) => client.get<any>("/bai-dang/quan-tri/dashboard", { params: range }).then((r) => r.data),
  postMonthly: (months = 12) => client.get<any[]>("/bai-dang/quan-tri/bieu-do-theo-thang", { params: { months } }).then((r) => r.data),
  categories: () => client.get<any>("/bai-dang/quan-tri/bieu-do-danh-muc").then((r) => r.data),
  users: (range: { from: string; to: string }) => client.get<any>("/nguoi-dung/quan-tri/dashboard", { params: range }).then((r) => r.data),
  userMonthly: (months = 12) => client.get<any[]>("/nguoi-dung/quan-tri/bieu-do-dang-ky", { params: { months } }).then((r) => r.data),
  payments: (range: { from: string; to: string }) => client.get<any>("/thanh-toan/quan-tri/dashboard", { params: range }).then((r) => r.data),
  reports: (limit = 4) => client.get<any>("/bao-cao/quan-tri/dashboard", { params: { limit } }).then((r) => r.data),
};

export const quanTriNguoiDungApi = {
  danhSach: () => client.get<NguoiDungListItem[]>("/quan-tri/nguoi-dung").then((r) => r.data),
  taoNhanVien: (data: { hoTen: string; email: string; soDienThoai?: string; matKhau: string; maVaiTro: string }) =>
    client.post<NguoiDungListItem>("/quan-tri/nguoi-dung/nhan-vien", data).then((r) => r.data),
  thongKe: async () => {
    const [tong, hoatDong, tamKhoa, dangKyMoiTrongThang] = await Promise.all([
      client.get<number>("/quan-tri/nguoi-dung/thong-ke/tong"),
      client.get<number>("/quan-tri/nguoi-dung/thong-ke/hoat-dong"),
      client.get<number>("/quan-tri/nguoi-dung/thong-ke/tam-khoa"),
      client.get<number>("/quan-tri/nguoi-dung/thong-ke/dang-ky-moi-trong-thang"),
    ]);
    return { tong: tong.data, hoatDong: hoatDong.data, tamKhoa: tamKhoa.data, dangKyMoiTrongThang: dangKyMoiTrongThang.data };
  },
  khoa: (id: number) => client.put(`/quan-tri/nguoi-dung/${id}/khoa`).then(() => undefined),
  moKhoa: (id: number) => client.put(`/quan-tri/nguoi-dung/${id}/mo-khoa`).then(() => undefined),
};

export const phanQuyenApi = {
  quyen: () => client.get<QuyenItem[]>("/phan-quyen/quyen").then((r) => r.data),
  vaiTro: () => client.get<VaiTroItem[]>("/phan-quyen/vai-tro").then((r) => r.data),
  taoVaiTro: (data: { ten: string; quyen: string[] }) => client.post<VaiTroItem>("/phan-quyen/vai-tro", data).then((r) => r.data),
  capNhatVaiTro: (id: number, data: { ten?: string; quyen?: string[] }) =>
    client.put<VaiTroItem>(`/phan-quyen/vai-tro/${id}`, data).then((r) => r.data),
  xoaVaiTro: (id: number) => client.delete(`/phan-quyen/vai-tro/${id}`).then(() => undefined),
  nguoiDung: (id: number) => client.get<PhanQuyenNguoiDung>(`/phan-quyen/nguoi-dung/${id}`).then((r) => r.data),
  capNhatNguoiDung: (id: number, data: { vaiTro: string[] }) =>
    client.put<PhanQuyenNguoiDung>(`/phan-quyen/nguoi-dung/${id}`, data).then((r) => r.data),
};
