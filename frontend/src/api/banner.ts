import client from "./client";
import type { Banner } from "../types";

export interface BannerTheme {
  trangChu: Banner | null;
  dichVu: Banner | null;
}

export const bannerApi = {
  danhSach: (viTri?: string) => client.get<Banner[]>("/banner", { params: { viTri } }).then((r) => r.data),
  chuDeHienTai: () => client.get<BannerTheme>("/banner/current").then((r) => r.data),
  apDungChuDe: (data: { trangChuUrl: string; dichVuUrl: string }) => client.put<BannerTheme>("/banner/current", data).then((r) => r.data),
  taiAnh: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return client.post<{ url: string }>("/banner/upload", form).then((r) => r.data.url);
  },
  tao: (data: { hinhAnh: string; viTri?: string | null }) => client.post<Banner>("/banner", data).then((r) => r.data),
  xoa: (id: number) => client.delete(`/banner/${id}`).then(() => undefined),
};
