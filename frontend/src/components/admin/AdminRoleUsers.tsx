import { useMemo, useState } from "react";
import { quanTriNguoiDungApi } from "../../api/quanTri";
import { Card } from "../account/FormControls";
import { Empty, ErrorBox } from "../common/State";
import { useFetch } from "../../hooks/useFetch";
import UserRolesDialog from "./UserRolesDialog";
import type { VaiTroItem } from "../../types";

interface Props {
  roles: VaiTroItem[];
}

export default function AdminRoleUsers({ roles }: Props) {
  const { data, loading, error, reload } = useFetch(() => quanTriNguoiDungApi.danhSach(), []);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const users = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi");
    return (data ?? []).filter((user) =>
      user.roles.some((role) => role !== "User") &&
      (roleFilter === "all" || user.roles.includes(roleFilter)) &&
      (!query || `${user.hoTen} ${user.email} ${user.id}`.toLocaleLowerCase("vi").includes(query)),
    );
  }, [data, search, roleFilter]);

  return (
    <section className="flex flex-col gap-space-md">
      <Card className="p-space-lg flex flex-col gap-space-md">
        <div>
          <h2 className="m-0 font-headline-2 text-headline-2 text-on-surface">Tài khoản nhân viên</h2>
        </div>
        <div className="admin-role-user-filters">
          <input
            className="admin-users-filter-select"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm nhân viên theo tên, email hoặc ID"
            aria-label="Tìm tài khoản để phân quyền"
          />
          <select className="admin-users-filter-select" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Lọc tài khoản theo vai trò">
            <option value="all">Tất cả vai trò</option>
            {roles.filter((role) => role.maVaiTro !== "User").map((role) => <option key={role.id} value={role.maVaiTro}>{role.ten}</option>)}
          </select>
        </div>
      </Card>

      {loading && <p className="m-0 p-space-lg text-on-surface-variant">Đang tải tài khoản…</p>}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!loading && !error && users.length === 0 && <Empty title={search ? "Không tìm thấy tài khoản phù hợp" : "Chưa có tài khoản để phân quyền"} />}

      {!loading && !error && users.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full border-collapse font-body-2 text-body-2 text-on-surface admin-users-table admin-role-table">
            <thead>
              <tr className="text-left text-on-surface-variant font-caption-bold text-caption-bold">
                <th className="p-space-md">TÀI KHOẢN</th>
                <th className="p-space-md">VAI TRÒ ĐƯỢC GÁN</th>
                <th className="p-space-md">QUYỀN THỰC TẾ</th>
                <th className="p-space-md">THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const staffRoles = user.roles.filter((role) => role !== "User");
                return (
                  <tr key={user.id} className="border-t border-surface-variant">
                    <td className="p-space-md"><strong>{user.hoTen}</strong><br /><small>{user.email} · #{user.id}</small></td>
                    <td className="p-space-md">{staffRoles.length ? staffRoles.join(", ") : <span className="text-on-surface-variant">User mặc định</span>}</td>
                    <td className="p-space-md">{staffRoles.length ? `${staffRoles.length} vai trò` : "Chưa cấp quyền nhân viên"}</td>
                    <td className="p-space-md"><button type="button" className="admin-user-view" onClick={() => setSelectedId(user.id)}>Chọn vai trò</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <UserRolesDialog idNguoiDung={selectedId} onClose={() => setSelectedId(null)} onSaved={reload} />
    </section>
  );
}
