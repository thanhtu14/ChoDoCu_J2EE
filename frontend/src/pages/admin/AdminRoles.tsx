import { useEffect, useState } from "react";
import { phanQuyenApi } from "../../api/quanTri";
import PermissionPicker from "../../components/admin/PermissionPicker";
import AdminRoleUsers from "../../components/admin/AdminRoleUsers";
import AdminEmployeeCreateForm from "../../components/admin/AdminEmployeeCreateForm";
import { Card, TextInput } from "../../components/account/FormControls";
import FormAlert from "../../components/auth/FormAlert";
import { ErrorBox } from "../../components/common/State";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import AdminRefreshButton from "../../components/admin/AdminRefreshButton";
import { useFetch } from "../../hooks/useFetch";
import type { VaiTroItem } from "../../types";
import { getErrorMessage } from "../../utils/error";

type Selected = number | "new" | null;

/** Quản lý vai trò: tạo vai trò mới, chọn quyền cho từng vai trò. */
export default function AdminRoles() {
  useDocumentTitle("Phân quyền");
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(async () => {
    const [vaiTro, quyen] = await Promise.all([
      phanQuyenApi.vaiTro(),
      phanQuyenApi.quyen(),
    ]);
    return { vaiTro, quyen };
  }, []);

  const [selected, setSelected] = useState<Selected>(null);
  const [ten, setTen] = useState("");
  const [quyen, setQuyen] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [section, setSection] = useState<"roles" | "users">("roles");
  const [employeeListVersion, setEmployeeListVersion] = useState(0);

  const current: VaiTroItem | undefined =
    typeof selected === "number"
      ? data?.vaiTro.find((v) => v.id === selected)
      : undefined;

  // Chọn vai trò đầu tiên khi tải xong.
  useEffect(() => {
    const firstEditableRole = data?.vaiTro.find((role) => role.maVaiTro !== "User");
    if (firstEditableRole && selected === null) setSelected(firstEditableRole.id);
  }, [data, selected]);

  useEffect(() => {
    setErr("");
    if (selected === "new") {
      setTen("");
      setQuyen([]);
    } else if (current) {
      setTen(current.ten);
      setQuyen(current.quyen);
    }
  }, [selected, current?.id, current?.quyen.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const locked = current?.maVaiTro === "Admin" || current?.maVaiTro === "User"; // Giữ vai trò gốc Admin/User an toàn
  if (loading) return <AdminPageSkeleton variant="roles" />;

  const save = async () => {
    setErr("");
    setBusy(true);
    try {
      if (selected === "new") {
        const created = await phanQuyenApi.taoVaiTro({ ten: ten.trim(), quyen });
        toast("Đã tạo vai trò.", "ok");
        setSelected(created.id);
      } else if (current) {
        await phanQuyenApi.capNhatVaiTro(current.id, {
          ten: current.laHeThong ? undefined : ten.trim(),
          quyen,
        });
        toast("Đã lưu vai trò. Quyền mới áp dụng khi người dùng đăng nhập lại.", "ok");
      }
      reload();
    } catch (e) {
      setErr(getErrorMessage(e, "Chưa lưu được vai trò."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!current || !window.confirm(`Xóa vai trò "${current.ten}"?`)) return;
    setRemoving(true);
    try {
      await phanQuyenApi.xoaVaiTro(current.id);
      toast("Đã xóa vai trò.", "ok");
      setSelected(null);
      reload();
    } catch (e) {
      setErr(getErrorMessage(e, "Chưa xóa được vai trò."));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="admin-simple-heading">
        <div>
          <h1 className="m-0 font-headline-1 text-headline-1 text-on-surface">Phân quyền</h1>
        </div>
        <AdminRefreshButton />
      </div>

      {data && (
        <Card className="p-space-lg">
          <div className="mb-space-sm">
            <h2 className="m-0 font-headline-2 text-headline-2 text-on-surface">Thống kê vai trò</h2>
            <p className="m-0 mt-space-2xs font-body-2 text-body-2 text-on-surface-variant">Số tài khoản đang được gán cho từng role, bao gồm cả role User.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-body-2 text-body-2 text-on-surface admin-users-table admin-role-table">
              <thead><tr className="text-left text-on-surface-variant font-caption-bold text-caption-bold"><th className="p-space-md">ROLE</th><th className="p-space-md">SỐ NGƯỜI DÙNG</th><th className="p-space-md">SỐ QUYỀN</th><th className="p-space-md">PHÂN LOẠI</th></tr></thead>
              <tbody>{data.vaiTro.map((role) => <tr key={role.id} className="border-t border-surface-variant"><td className="p-space-md"><strong>{role.ten}</strong></td><td className="p-space-md">{role.soNguoiDung.toLocaleString("vi-VN")}</td><td className="p-space-md">{role.quyen.length}</td><td className="p-space-md">{role.maVaiTro === "User" ? "Role mặc định" : role.laHeThong ? "Role hệ thống" : "Role tùy chỉnh"}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-space-xs" role="tablist" aria-label="Nội dung phân quyền">
        <button type="button" role="tab" aria-selected={section === "roles"} onClick={() => setSection("roles")} className={`px-space-lg py-space-sm rounded-lg border-0 cursor-pointer font-button-text text-button-text transition-colors ${section === "roles" ? "bg-primary-container text-on-primary hover:bg-primary" : "bg-surface-container-low text-on-surface hover:bg-surface-container-high"}`}>Vai trò &amp; quyền</button>
        <button type="button" role="tab" aria-selected={section === "users"} onClick={() => setSection("users")} className={`px-space-lg py-space-sm rounded-lg border-0 cursor-pointer font-button-text text-button-text transition-colors ${section === "users" ? "bg-primary-container text-on-primary hover:bg-primary" : "bg-surface-container-low text-on-surface hover:bg-surface-container-high"}`}>Tạo tài khoản &amp; nhân viên</button>
      </div>

      {section === "users" && data && <div className="flex flex-col gap-space-lg"><AdminEmployeeCreateForm roles={data.vaiTro} onCreated={() => { reload(); setEmployeeListVersion((version) => version + 1); }} /><AdminRoleUsers key={employeeListVersion} roles={data.vaiTro} /></div>}

      {section === "roles" && loading && <AdminPageSkeleton variant="form" />}
      {section === "roles" && !loading && error && (
        <ErrorBox
          message={error}
          onRetry={reload}
        />
      )}

      {section === "roles" && !loading && data && (
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-space-lg items-start">
          <Card className="p-space-sm flex flex-col gap-space-2xs">
            {data.vaiTro.filter((role) => role.maVaiTro !== "User").map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelected(v.id)}
                className={`w-full text-left px-space-md py-space-sm rounded-lg border-0 cursor-pointer font-body-2 text-body-2 ${selected === v.id ? "bg-primary-container text-on-primary" : "bg-transparent text-on-surface hover:bg-surface-container-low"}`}
              >
                <div className="font-caption-bold text-caption-bold">{v.ten}</div>
                <div className="font-caption text-caption opacity-80">
                  {v.soNguoiDung} người · {v.quyen.length} quyền
                </div>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelected("new")}
              className={`w-full text-left px-space-md py-space-sm rounded-lg border-0 cursor-pointer font-caption-bold text-caption-bold ${selected === "new" ? "bg-primary-container text-on-primary" : "bg-surface-container-low text-primary hover:bg-surface-container-high"}`}
            >
              + Vai trò mới
            </button>
          </Card>

          {(selected === "new" || current) && (
            <Card className="p-space-xl flex flex-col gap-space-lg">
              <TextInput
                id="ten-vai-tro"
                label="Tên vai trò"
                required
                value={ten}
                onChange={(e) => setTen(e.target.value)}
                readOnly={current?.laHeThong}
                hint={
                  current?.laHeThong
                    ? "Vai trò hệ thống, không đổi tên hoặc xóa được."
                    : undefined
                }
              />
              {locked && (
                <FormAlert message={current?.maVaiTro === "Admin" ? "Admin luôn có đầy đủ quyền, không thể chỉnh sửa." : "Vai trò User là vai trò mặc định cho khách hàng, không thể chỉnh sửa quyền."} />
              )}
              <PermissionPicker
                quyen={data.quyen}
                selected={quyen}
                onChange={setQuyen}
                disabled={locked}
              />
              {err && <FormAlert message={err} />}
              <div className="flex justify-between gap-space-sm">
                <div>
                  {current && !current.laHeThong && (
                    <button
                      type="button"
                      onClick={remove}
                      disabled={busy || removing}
                      className="h-11 px-space-lg rounded-xl border-0 cursor-pointer bg-error-container text-on-error-container font-button-text text-button-text"
                    >
                      {removing && <span className="admin-action-spinner" aria-hidden="true" />}
                      {removing ? "Đang xóa…" : "Xóa vai trò"}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={save}
                  disabled={busy || locked}
                  className="h-11 px-space-lg rounded-xl border-0 cursor-pointer bg-primary-container hover:bg-primary text-on-primary font-button-text text-button-text disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {busy && <span className="admin-action-spinner" aria-hidden="true" />}
                  {busy
                    ? "Đang lưu…"
                    : selected === "new"
                      ? "Tạo vai trò"
                      : "Lưu thay đổi"}
                </button>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
