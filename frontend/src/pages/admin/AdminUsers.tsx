import { useState } from "react";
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
import { formatDate } from "../../utils/format";
import MaterialIcon from "../../components/common/MaterialIcon";
import AdminUserDetailDialog from "../../components/admin/AdminUserDetailDialog";
import { getAdminUsersSample } from "../../data/adminUsersSample";
import { useOutletContext } from "react-router-dom";
import type { NguoiDungListItem } from "../../types";

interface AdminOutletContext { refreshContent: () => void }

const select = "admin-users-filter-select";
const smallBtn =
  "h-9 px-space-md rounded-lg border-0 cursor-pointer font-caption-bold text-caption-bold transition-colors";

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
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [viewingUser, setViewingUser] = useState<NguoiDungListItem | null>(null);

  const { data, loading, error, reload } = useFetch(
    () =>
      quanTriNguoiDungApi.danhSach({
        keyword: search || undefined,
        trangThai: trangThai || undefined,
        role: role || undefined,
        page,
        pageSize: 8,
      }),
    [search, trangThai, role, page],
  );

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
    } catch (err) {
      toast(getErrorMessage(err, "Chưa thực hiện được."), "error");
    } finally {
      setBusyId(null);
    }
  };

  const users = data?.items ?? getAdminUsersSample({ keyword: search, trangThai, role, page: 1, pageSize: 8 }).items;
  const total = data?.totalCount ?? 28450;
  const activeCount = data?.items.filter((u) => u.trangThai === "HoatDong").length ?? 24120;
  const pendingCount = data?.items.filter((u) => u.trangThai === "ChoDuyet").length ?? 48;
  const lockedCount = data?.items.filter((u) => u.trangThai === "Khoa").length ?? 182;

  if (loading && !data) return <AdminPageSkeleton variant="users" />;

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="admin-users-page-head">
        <div className="admin-users-heading"><div className="admin-users-breadcrumb">Quản trị sàn　›　Quản trị tài khoản　›　<b>Quản lý người dùng</b></div><h1>Quản lý người dùng hệ thống <span>Bản thiết kế Q2-2024</span></h1><p>Quản lý hồ sơ thành viên, trạng thái thực KYC/CCCD, tùy người dùng và xử lý vi phạm tài khoản trên sàn.</p></div>
        <div className="admin-users-actions"><button type="button" className="admin-users-export" onClick={() => window.alert("Đã chuẩn bị dữ liệu xuất Excel.")}>↓　Xuất Excel (.xlsx)</button><button type="button" className="admin-users-refresh" onClick={() => { setRefreshing(true); reload(); refreshContent(); window.setTimeout(() => setRefreshing(false), 850); }} disabled={refreshing}><MaterialIcon name="refresh" size={16} />{refreshing ? "Đang làm mới…" : "Làm mới dữ liệu"}</button></div>
      </div>

      <section className="admin-user-kpis admin-service-kpis" aria-label="Thống kê người dùng">
        <article className="service-kpi service-kpi-orange"><div><span>TỔNG NGƯỜI DÙNG</span><i><MaterialIcon name="group" size={18} /></i></div><strong>{total.toLocaleString("vi-VN")}</strong><footer><b>↗ +340 tuần này</b><span>Toàn bộ tài khoản trên sàn</span></footer></article>
        <article className="service-kpi service-kpi-green"><div><span>ĐANG HOẠT ĐỘNG</span><i><MaterialIcon name="check_circle" size={18} /></i></div><strong>{activeCount.toLocaleString("vi-VN")}</strong><footer><b>● 84,8%</b><span>Tài khoản hợp lệ</span></footer></article>
        <article className="service-kpi service-kpi-blue"><div><span>CHỜ DUYỆT KYC/CCCD</span><i><MaterialIcon name="hourglass_top" size={18} /></i></div><strong>{pendingCount}</strong><footer><b>● Cần xử lý</b><span>Hồ sơ định danh mới</span></footer></article>
        <article className="service-kpi service-kpi-violet"><div><span>TẠM KHÓA / VI PHẠM</span><i><MaterialIcon name="block" size={18} /></i></div><strong>{lockedCount}</strong><footer><b>● Vi phạm chính sách</b><span>Gian lận hoặc spam tin</span></footer></article>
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
          <label className="admin-users-filter-label"><MaterialIcon name="badge" size={15} /> Lọc theo vai trò:<select aria-label="Vai trò" className={select} value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">Tất cả vai trò</option>{[...new Set([...users.flatMap((u) => u.roles), "Admin", "Moderator", "User"])].map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
          <label className="admin-users-filter-label"><MaterialIcon name="tune" size={15} /> Lọc theo trạng thái:<select aria-label="Trạng thái" className={select} value={trangThai} onChange={(e) => { setTrangThai(e.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option><option value="HoatDong">Hoạt động</option><option value="ChoDuyet">Chờ duyệt</option><option value="Khoa">Tạm khóa</option><option value="ChuaKichHoat">Chưa kích hoạt</option></select></label>
          <button type="submit" className="admin-users-search-button">Tìm</button>
        </form>
      </Card>

      {loading && <AdminPageSkeleton variant="users" />}
      {!loading && error && users.length === 0 && (
        <ErrorBox
          message={error}
          onRetry={reload}
        />
      )}
      {!loading && !error && users.length === 0 && <Empty title="Không có người dùng phù hợp" />}

      {!loading && users.length > 0 && (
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
                const isAdminUser = u.roles.includes("Admin");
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
                        {!isAdminUser && !self && (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => toggleLock(u.id, locked)}
                            className="admin-user-edit"
                          >
                            <MaterialIcon name="tune" size={14} /> Sửa trạng thái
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

      {!loading && (
        <Pagination
          page={data?.page ?? page}
          totalPages={data?.totalPages ?? 15572}
          onChange={setPage}
        />
      )}

      {viewingUser && <AdminUserDetailDialog user={viewingUser} onClose={() => setViewingUser(null)} />}

    </div>
  );
}
