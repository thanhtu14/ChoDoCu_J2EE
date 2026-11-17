import type { NguoiDungListItem, PagedResult } from "../types";

/** Dữ liệu xem trước; giữ nguyên shape API để có thể thay bằng dữ liệu BE. */
export const adminUsersSample: NguoiDungListItem[] = [
  { id: 91001, hoTen: "Trần Anh Dũng", email: "dung.tran@gmail.com", soDienThoai: "0912 845 555", roles: ["VIP Pro"], luotDang: 34, ngayTao: "2026-10-28T08:00:00", trangThai: "HoatDong", khoaDen: null },
  { id: 91002, hoTen: "Lê Thị Mai Hương", email: "huong.le@outlook.com", soDienThoai: "0988 312 000", roles: ["Cá nhân"], luotDang: 12, ngayTao: "2026-10-25T09:30:00", trangThai: "ChoDuyet", khoaDen: null },
  { id: 91003, hoTen: "Vũ Tiến Dũng", email: "tiendung.vu@gmail.com", soDienThoai: "0903 119 000", roles: ["Cá nhân"], luotDang: 8, ngayTao: "2026-10-21T11:20:00", trangThai: "Khoa", khoaDen: null },
  { id: 91004, hoTen: "Hoàng Văn Nam", email: "nam.hoang@gmail.com", soDienThoai: "0977 452 000", roles: ["Người mua"], luotDang: 3, ngayTao: "2026-10-18T12:15:00", trangThai: "HoatDong", khoaDen: null },
  { id: 91005, hoTen: "Phạm Quốc Bảo", email: "bao.pham@gmail.com", soDienThoai: "0938 822 000", roles: ["Xe cộ"], luotDang: 21, ngayTao: "2026-10-14T08:45:00", trangThai: "HoatDong", khoaDen: null },
  { id: 91006, hoTen: "Khổng Minh Đạt", email: "dat.khong@gmail.com", soDienThoai: "0909 999 444", roles: ["Gian hàng"], luotDang: 0, ngayTao: "2026-10-10T15:10:00", trangThai: "Khoa", khoaDen: null },
  { id: 91007, hoTen: "Nguyễn Thu Thảo", email: "thao.nguyen@gmail.com", soDienThoai: "0945 231 111", roles: ["Sinh viên"], luotDang: 5, ngayTao: "2026-10-06T10:00:00", trangThai: "HoatDong", khoaDen: null },
  { id: 91008, hoTen: "Đinh Quang Huy", email: "huy.dinh@yahoo.com", soDienThoai: "0369 444 999", roles: ["Mới"], luotDang: 0, ngayTao: "2026-10-02T07:30:00", trangThai: "ChuaKichHoat", khoaDen: null },
];

export function getAdminUsersSample(params: { keyword?: string; trangThai?: string; role?: string; page: number; pageSize: number }): PagedResult<NguoiDungListItem> {
  const keyword = params.keyword?.toLocaleLowerCase("vi") ?? "";
  const matched = adminUsersSample.filter((user) =>
    (!keyword || `${user.hoTen} ${user.email} ${user.soDienThoai ?? ""}`.toLocaleLowerCase("vi").includes(keyword)) &&
    (!params.trangThai || user.trangThai === params.trangThai) &&
    (!params.role || user.roles.includes(params.role)),
  );
  const totalPages = Math.max(1, Math.ceil(matched.length / params.pageSize));
  return { items: matched.slice((params.page - 1) * params.pageSize, params.page * params.pageSize), totalCount: matched.length, page: params.page, pageSize: params.pageSize, totalPages };
}
