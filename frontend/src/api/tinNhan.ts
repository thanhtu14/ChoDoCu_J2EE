import client from "./client";
import type { HoiThoai, PagedResult, TinNhan } from "../types";

type ApiHoiThoai = {
  id: number;
  idNguoiDung?: number;
  idNguoiDungKia?: number;
  hoTen?: string;
  tenNguoiDungKia?: string;
  anhNguoiDung?: string | null;
  anhNguoiDungKia?: string | null;
  tinNhanCuoi?: { noiDung?: string; ngayTao?: string; ngayGui?: string; idNguoiGui?: number; daXem?: boolean; daDoc?: boolean } | string | null;
};
export type ApiTinNhan = Omit<TinNhan, "daXem" | "ngayTao"> & { daXem?: boolean; daDoc?: boolean; ngayTao?: string; ngayGui?: string };

/** Chuẩn hoá tin nhắn BE (daDoc/ngayGui) về kiểu TinNhan của FE. Dùng cho cả API và sự kiện realtime. */
export const chuanHoaTinNhan = (m: ApiTinNhan): TinNhan => ({
  ...m,
  daXem: m.daXem ?? m.daDoc ?? false,
  ngayTao: m.ngayTao ?? m.ngayGui ?? "",
});

export const tinNhanApi = {
  hoiThoai: () => client.get<ApiHoiThoai[]>("/tin-nhan/hoi-thoai").then((r) => r.data.map((h): HoiThoai => {
    const last = typeof h.tinNhanCuoi === "object" && h.tinNhanCuoi !== null ? h.tinNhanCuoi : null;
    return {
      id: h.id,
      idNguoiDungKia: h.idNguoiDungKia ?? h.idNguoiDung ?? 0,
      tenNguoiDungKia: h.tenNguoiDungKia ?? h.hoTen ?? "",
      anhNguoiDungKia: h.anhNguoiDungKia ?? h.anhNguoiDung ?? null,
      tinNhanCuoi: last ? last.noiDung ?? null : typeof h.tinNhanCuoi === "string" ? h.tinNhanCuoi : null,
      thoiGianCuoi: last ? last.ngayTao ?? last.ngayGui ?? null : null,
      idNguoiGuiCuoi: last?.idNguoiGui ?? null,
      daXemCuoi: last ? last.daXem ?? last.daDoc ?? false : true,
    };
  })),
  /** page 1 = tin mới nhất; mỗi trang BE trả theo thứ tự thời gian tăng dần. */
  tinNhan: (idHoiThoai: number, page = 1, pageSize = 30) =>
    client
      .get<PagedResult<ApiTinNhan>>(`/tin-nhan/hoi-thoai/${idHoiThoai}`, { params: { page, pageSize } })
      .then((r) => ({ ...r.data, items: r.data.items.map(chuanHoaTinNhan) })),
  /** Đánh dấu đã xem tin của người kia trong hội thoại đang mở. */
  daXem: (idHoiThoai: number) => client.put(`/tin-nhan/hoi-thoai/${idHoiThoai}/da-xem`).then(() => undefined),
  /** Tổng số tin nhắn chưa đọc của người dùng hiện tại. */
  demChuaDoc: () => client.get<{ soLuong: number }>("/tin-nhan/chua-doc").then((r) => r.data.soLuong),
  gui: (idNguoiNhan: number, noiDung: string) =>
    client.post<ApiTinNhan>("/tin-nhan", { idNguoiNhan, noiDung }).then((r) => chuanHoaTinNhan(r.data)),
};
