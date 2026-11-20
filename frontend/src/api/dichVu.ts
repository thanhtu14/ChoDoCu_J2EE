import client from "./client";
import type { DichVu, MuaDichVuResponse } from "../types";

export const dichVuApi = {
  danhSach: () => client.get<DichVu[]>("/dich-vu").then((r) => r.data),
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
