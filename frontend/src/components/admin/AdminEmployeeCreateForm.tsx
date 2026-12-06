import { useState, type FormEvent } from "react";
import { quanTriNguoiDungApi } from "../../api/quanTri";
import { Card, PasswordInput, SelectInput, TextInput } from "../account/FormControls";
import FormAlert from "../auth/FormAlert";
import { useToast } from "../../contexts/ToastContext";
import type { VaiTroItem } from "../../types";
import { getErrorMessage } from "../../utils/error";

interface Props {
  roles: VaiTroItem[];
  onCreated: () => void;
}

export default function AdminEmployeeCreateForm({ roles, onCreated }: Props) {
  const toast = useToast();
  const [hoTen, setHoTen] = useState("");
  const [email, setEmail] = useState("");
  const [soDienThoai, setSoDienThoai] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [maVaiTro, setMaVaiTro] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selectableRoles = roles.filter((role) => role.maVaiTro !== "User");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const created = await quanTriNguoiDungApi.taoNhanVien({
        hoTen: hoTen.trim(),
        email: email.trim(),
        soDienThoai: soDienThoai.trim() || undefined,
        matKhau,
        maVaiTro,
      });
      toast(`Đã tạo tài khoản ${created.hoTen} với role ${maVaiTro}.`, "ok");
      setHoTen("");
      setEmail("");
      setSoDienThoai("");
      setMatKhau("");
      setMaVaiTro("");
      onCreated();
    } catch (cause) {
      setError(getErrorMessage(cause, "Chưa tạo được tài khoản nhân viên."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-space-lg flex flex-col gap-space-md">
      <div>
        <h2 className="m-0 font-headline-2 text-headline-2 text-on-surface">Tạo tài khoản mới</h2>
        <p className="m-0 mt-space-2xs font-body-2 text-body-2 text-on-surface-variant">
          Chọn role công việc ngay khi tạo. Tài khoản mới không thể được tạo với role User.
        </p>
      </div>
      <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
        <TextInput id="employee-name" label="Họ và tên" required maxLength={150} value={hoTen} onChange={(event) => setHoTen(event.target.value)} />
        <TextInput id="employee-email" label="Email đăng nhập" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        <TextInput id="employee-phone" label="Số điện thoại" type="tel" maxLength={20} value={soDienThoai} onChange={(event) => setSoDienThoai(event.target.value)} hint="Có thể để trống; hệ thống sẽ tạo giá trị nội bộ cho tài khoản." />
        <PasswordInput id="employee-password" label="Mật khẩu ban đầu" required minLength={8} maxLength={72} value={matKhau} onChange={(event) => setMatKhau(event.target.value)} hint="Tối thiểu 8 ký tự. Chia sẻ mật khẩu an toàn với nhân viên." />
        <SelectInput id="employee-role" label="Role tài khoản" required value={maVaiTro} onChange={(event) => setMaVaiTro(event.target.value)}>
          <option value="">Chọn role</option>
          {selectableRoles.map((role) => <option key={role.id} value={role.maVaiTro}>{role.ten}</option>)}
        </SelectInput>
        {error && <div className="md:col-span-2"><FormAlert message={error} /></div>}
        <div className="md:col-span-2 flex justify-end">
          <button type="submit" disabled={saving || selectableRoles.length === 0} className="h-11 px-space-lg rounded-xl border-0 cursor-pointer bg-primary-container hover:bg-primary text-on-primary font-button-text text-button-text disabled:opacity-60 disabled:cursor-not-allowed">
            {saving ? "Đang tạo…" : "Tạo tài khoản nhân viên"}
          </button>
        </div>
      </form>
    </Card>
  );
}
