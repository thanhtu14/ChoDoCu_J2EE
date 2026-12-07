import client from "./client";
import type { DanhMuc, ThuocTinhSanPham } from "../types";

export const danhMucApi = {
  cay: () => client.get<DanhMuc[]>("/danh-muc").then((r) => r.data),
  /** Thuộc tính sản phẩm áp dụng cho danh mục (gồm thuộc tính chung và của danh mục cha). */
  thuocTinh: (idDanhMuc: number) =>
    client.get<ThuocTinhSanPham[]>(`/danh-muc/${idDanhMuc}/thuoc-tinh`).then((r) => r.data),
  tao: (data: { idDanhMucCha: number | null; tenDanhMuc: string; anhDanhMuc?: string | null }) =>
    client.post<DanhMuc>("/danh-muc", data).then((r) => r.data),
  capNhat: (id: number, data: { tenDanhMuc: string; anhDanhMuc?: string | null; trangThai: string }) =>
    client.put<DanhMuc>(`/danh-muc/${id}`, data).then((r) => r.data),
  xoa: (id: number) => client.delete(`/danh-muc/${id}`).then(() => undefined),
};
