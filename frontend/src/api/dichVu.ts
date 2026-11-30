import client from "./client";
import type { DichVu, MuaDichVuResponse } from "../types";

export const dichVuApi = {
  danhSach: () => client.get<DichVu[]>("/dich-vu").then((r) => r.data),
  danhSachQuanTri: () => client.get<DichVu[]>("/dich-vu/quan-tri").then((r) => r.data),
  tongLuotMuaQuanTri: () => client.get<number>("/dich-vu/quan-tri/thong-ke/luot-mua").then((r) => r.data),
  goiUaChuongQuanTri: () => client.get<{ mostPopularService: string; purchasesByService: Record<number, number> }>("/dich-vu/quan-tri/thong-ke/goi-ua-chuong").then((r) => r.data),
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
