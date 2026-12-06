import { useEffect, useMemo, useRef, useState } from "react";
import { quanTriNguoiDungApi } from "../../api/quanTri";
import { Card } from "../../components/account/FormControls";
import Pagination from "../../components/common/Pagination";
import { Empty, ErrorBox } from "../../components/common/State";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { getErrorMessage } from "../../utils/error";
import MaterialIcon from "../../components/common/MaterialIcon";
import AdminUserDetailDialog from "../../components/admin/AdminUserDetailDialog";
import { useOutletContext } from "react-router-dom";
import type { NguoiDungListItem } from "../../types";

interface AdminOutletContext { refreshContent: () => void }

const select = "admin-users-filter-select";

function roleColorStyle(role: string): React.CSSProperties {
  let hash = 2166136261;
  for (const char of role.trim().toLocaleLowerCase("vi")) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  const hue = (hash >>> 0) % 360;
  return {
    backgroundColor: `hsl(${hue} 70% 94%)`,
    color: `hsl(${hue} 48% 34%)`,
    "--role-accent": `hsl(${hue} 55% 48%)`,
  } as React.CSSProperties;
}

export default function AdminUsers() {
  useDocumentTitle("Quản lý người dùng");
  const toast = useToast();
  const { user } = useAuth();
  const { refreshContent } = useOutletContext<AdminOutletContext>();
  const [refreshing, setRefreshing] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [trangThai, setTrangThai] = useState("");
  const [role, setRole] = useState("");
  const [thangDangKy, setThangDangKy] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [viewingUser, setViewingUser] = useState<NguoiDungListItem | null>(null);
  const [filterLoading, setFilterLoading] = useState(false);
  const firstFilterRender = useRef(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(keyword.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    if (firstFilterRender.current) {
      firstFilterRender.current = false;
      return;
    }
    setFilterLoading(true);
    const timer = window.setTimeout(() => setFilterLoading(false), 360);
    return () => window.clearTimeout(timer);
  }, [search, trangThai, role, thangDangKy, page]);

  const { data: allUsers, loading, error, reload } = useFetch(() => quanTriNguoiDungApi.danhSach(), []);
  const { data: stats, reload: reloadStats } = useFetch(() => quanTriNguoiDungApi.thongKe(), []);

  const toggleLock = async (id: number, locked: boolean) => {
    if (
      !locked &&
      !window.confirm("Khóa tài khoản này? Người dùng sẽ không đăng nhập được.")
    )
      return;
    setBusyId(id);
    try {
      if (locked) await quanTriNguoiDungApi.moKhoa(id);
      else await quanTriNguoiDungApi.khoa(id);
      toast(locked ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản.", "ok");
      reload();
      reloadStats();
    } catch (err) {
      toast(getErrorMessage(err, "Chưa thực hiện được."), "error");
    } finally {
      setBusyId(null);
    }
  };

  const pageSize = 12;
  const roles = useMemo(() => [...new Set((allUsers ?? []).flatMap((u) => u.roles))].sort(), [allUsers]);
  const filteredUsers = useMemo(() => {
    const normalizedKeyword = search.toLocaleLowerCase("vi");
    return (allUsers ?? []).filter((u) =>
      (!normalizedKeyword || `${u.id} ${u.hoTen} ${u.soDienThoai ?? ""} ${u.email}`.toLocaleLowerCase("vi").includes(normalizedKeyword)) &&
      (!trangThai || u.trangThai === trangThai) &&
      (!role || u.roles.includes(role)) &&
      (!thangDangKy || Number(u.ngayTao.slice(5, 7)) === Number(thangDangKy)),
    );
  }, [allUsers, search, trangThai, role, thangDangKy]);
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const users = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  if (loading && !allUsers) return <AdminPageSkeleton variant="users" />;

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="admin-users-page-head">
        <div className="admin-users-heading"><h1>Quản lý người dùng hệ thống <span>Bản thiết kế Q2-2024</span></h1><p>Quản lý hồ sơ thành viên, trạng thái thực KYC/CCCD, tùy người dùng và xử lý vi phạm tài khoản trên sàn.</p></div>
        <div className="admin-users-actions"><button type="button" className="admin-users-export" onClick={() => window.alert("Đã chuẩn bị dữ liệu xuất Excel.")}>↓　Xuất Excel (.xlsx)</button><button type="button" className="admin-users-refresh" onClick={() => { setRefreshing(true); reload(); reloadStats(); refreshContent(); window.setTimeout(() => setRefreshing(false), 850); }} disabled={refreshing}><MaterialIcon name="refresh" size={16} />{refreshing ? "Đang làm mới…" : "Làm mới dữ liệu"}</button></div>
      </div>

      <section className="admin-user-kpis admin-service-kpis" aria-label="Thống kê người dùng">
        <article className="service-kpi service-kpi-orange"><div><span>TỔNG NGƯỜI DÙNG</span><i><MaterialIcon name="group" size={18} /></i></div><strong>{(stats?.tong ?? 0).toLocaleString("vi-VN")}</strong><footer><b>● Toàn hệ thống</b><span>Toàn bộ tài khoản trên sàn</span></footer></article>
        <article className="service-kpi service-kpi-green"><div><span>ĐANG HOẠT ĐỘNG</span><i><MaterialIcon name="check_circle" size={18} /></i></div><strong>{(stats?.hoatDong ?? 0).toLocaleString("vi-VN")}</strong><footer><b>● Tài khoản hợp lệ</b><span>Trạng thái đang hoạt động</span></footer></article>
        <article className="service-kpi service-kpi-blue"><div><span>TẠM KHÓA / VI PHẠM</span><i><MaterialIcon name="block" size={18} /></i></div><strong>{(stats?.tamKhoa ?? 0).toLocaleString("vi-VN")}</strong><footer><b>● Đang tạm khóa</b><span>Tài khoản không hoạt động</span></footer></article>
        <article className="service-kpi service-kpi-violet"><div><span>ĐĂNG KÝ MỚI TRONG THÁNG</span><i><MaterialIcon name="person_add" size={18} /></i></div><strong>{(stats?.dangKyMoiTrongThang ?? 0).toLocaleString("vi-VN")}</strong><footer><b>● Tháng hiện tại</b><span>Tài khoản đăng ký mới</span></footer></article>
      </section>

      <Card className="p-space-lg admin-users-toolbar-card">
        <form
          className="admin-users-toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(keyword.trim());
          }}
        >
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo Họ tên, SĐT, Email, ID..."
            aria-label="Từ khóa"
            className={`${select} admin-users-search`}
          />
          <label className="admin-users-filter-label"><MaterialIcon name="badge" size={15} /> Lọc theo vai trò:<select aria-label="Vai trò" className={select} value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">Tất cả vai trò</option>{roles.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
          <label className="admin-users-filter-label"><MaterialIcon name="tune" size={15} /> Lọc theo trạng thái:<select aria-label="Trạng thái" className={select} value={trangThai} onChange={(e) => { setTrangThai(e.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option><option value="HoatDong">Hoạt động</option><option value="Khoa">Tạm khóa</option></select></label>
          <label className="admin-users-filter-label"><MaterialIcon name="calendar_month" size={15} /> Tháng đăng ký:<select aria-label="Tháng đăng ký" className={select} value={thangDangKy} onChange={(e) => { setThangDangKy(e.target.value); setPage(1); }}><option value="">Tất cả các tháng</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>Tháng {index + 1}</option>)}</select></label>
        </form>
      </Card>

      {loading && <AdminPageSkeleton variant="users" />}
      {!loading && error && !allUsers && (
        <ErrorBox
          message={error}
          onRetry={reload}
        />
      )}
      {!loading && !filterLoading && !error && users.length === 0 && <Empty title="Không có người dùng phù hợp" />}

      {!loading && filterLoading && (
        <Card className="overflow-x-auto admin-users-filter-skeleton" role="status" aria-label="Đang lọc danh sách người dùng">
          <table className="w-full border-collapse font-body-2 text-body-2 text-on-surface admin-users-table" aria-busy="true">
            <thead><tr><th className="p-space-md admin-users-check"/><th className="p-space-md">NGƯỜI DÙNG / LIÊN HỆ</th><th className="p-space-md">VAI TRÒ</th><th className="p-space-md">TRẠNG THÁI</th><th className="p-space-md">THAO TÁC</th></tr></thead>
            <tbody>{Array.from({ length: 7 }, (_, row) => <tr key={row} aria-hidden="true"><td><i/></td><td><i/></td><td><i/></td><td><i/></td><td><i/></td></tr>)}</tbody>
          </table>
        </Card>
      )}

      {!loading && !filterLoading && users.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full border-collapse font-body-2 text-body-2 text-on-surface admin-users-table">
            <thead>
              <tr className="text-left text-on-surface-variant font-caption-bold text-caption-bold">
                <th className="p-space-md admin-users-check"><input type="checkbox" aria-label="Chọn tất cả" /></th>
                <th className="p-space-md">NGƯỜI DÙNG / LIÊN HỆ</th>
                <th className="p-space-md">VAI TRÒ</th>
                <th className="p-space-md">TRẠNG THÁI</th>
                <th className="p-space-md">THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const locked = u.trangThai === "Khoa";
                const self = u.id === user?.idNguoiDung;
                return (
                  <tr
                    key={u.id}
                    className="border-t border-surface-variant"
                  >
                    <td className="p-space-md admin-users-check"><input type="checkbox" aria-label={`Chọn ${u.hoTen}`} /></td>
                    <td className="p-space-md"><div className="admin-user-contact"><span className={`admin-user-avatar avatar-${u.id % 6}`}>{u.hoTen.split(/\s+/).slice(-1)[0].slice(0, 1)}</span><div><strong>{u.hoTen}</strong><small>{u.soDienThoai ?? "Chưa cập nhật SĐT"} · {u.email}</small><em>ID: #USR-{u.id}</em></div></div>
                    </td>
                    <td className="p-space-md">
                      <div className="flex flex-wrap gap-space-2xs">
                        {u.roles.map((r) => (
                          <span
                            key={r}
                            className="admin-user-role"
                            style={roleColorStyle(r)}
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-space-md">
                      <span className={`admin-user-state ${locked ? "is-locked" : u.trangThai === "ChoDuyet" ? "is-pending" : u.trangThai === "ChuaKichHoat" ? "is-inactive" : "is-active"}`}><i />{locked ? "Tạm khóa" : u.trangThai === "ChoDuyet" ? "Chờ duyệt" : u.trangThai === "ChuaKichHoat" ? "Chưa kích hoạt" : "Hoạt động"}</span>
                      {u.khoaDen && (
                        <div className="font-caption text-caption text-on-surface-variant">
                          Khóa tạm đến {new Date(u.khoaDen).toLocaleTimeString("vi-VN")}
                        </div>
                      )}
                    </td>
                    <td className="p-space-md">
                      <div className="admin-user-actions">
                        <button type="button" className="admin-user-view" onClick={() => setViewingUser(u)}><MaterialIcon name="visibility" size={15} /> Xem chi tiết</button>
                        {user?.permissions?.includes("NguoiDung.Khoa") && !self && (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => toggleLock(u.id, locked)}
                            className={`admin-user-edit ${locked ? "admin-user-unlock" : "admin-user-lock"}`}
                          >
                            <MaterialIcon name={locked ? "lock_open" : "lock"} size={14} /> {locked ? "Mở người dùng" : "Khóa người dùng"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {!loading && !filterLoading && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
        />
      )}

      {viewingUser && <AdminUserDetailDialog user={viewingUser} onClose={() => setViewingUser(null)} />}
    </div>
  );
}
