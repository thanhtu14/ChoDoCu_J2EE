import type { NguoiDungListItem } from "../../types";
import MaterialIcon from "../common/MaterialIcon";
import { createPortal } from "react-dom";
import { useEffect } from "react";

interface Props { user: NguoiDungListItem; onClose: () => void }

const profileExtras: Record<number, { birthDate: string; gender: string; city: string; district: string; posts: number; boosts: number; phoneVerified: boolean; cccd: string }> = {
  91001: { birthDate: "18/09/1988", gender: "Nam", city: "TP. Hà Nội", district: "Phường Láng Hạ, Quận Ba Đình", posts: 42, boosts: 15, phoneVerified: true, cccd: "079088******" },
  91002: { birthDate: "12/04/1995", gender: "Nữ", city: "TP. Hồ Chí Minh", district: "Phường Bến Nghé, Quận 1", posts: 18, boosts: 8, phoneVerified: true, cccd: "079095******" },
};

function Field({ label, value }: { label: string; value: string }) {
  return <div className="admin-user-detail-field"><small>{label}</small><strong>{value || "Chưa cập nhật"}</strong></div>;
}

export default function AdminUserDetailDialog({ user, onClose }: Props) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);
  const extra = profileExtras[user.id] ?? { birthDate: "Chưa cập nhật", gender: "Chưa cập nhật", city: "Chưa cập nhật", district: "Chưa cập nhật", posts: user.luotDang, boosts: 0, phoneVerified: false, cccd: "Chưa xác thực" };
  const active = user.trangThai === "HoatDong";
  return createPortal(<div className="admin-user-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="admin-user-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-user-detail-title">
      <header className="admin-user-detail-top"><div><h2 id="admin-user-detail-title">Hồ sơ người dùng: {user.hoTen} (ID: #{user.id})</h2><span className={`admin-user-detail-status ${active ? "is-active" : "is-locked"}`}>● {active ? "HOẠT ĐỘNG" : user.trangThai.toLocaleUpperCase("vi")}</span></div><button type="button" className="admin-user-detail-close" onClick={onClose}>←　Quay lại danh sách người dùng</button></header>
      <div className="admin-user-detail-summary"><div className="admin-user-detail-avatar">{user.hoTen.split(/\s+/).slice(-1)[0].slice(0, 1)}</div><div><strong>{user.hoTen}</strong><span>{user.email}</span><small>Mã thành viên: #USR-{user.id}　·　Ngày tham gia: {new Date(user.ngayTao).toLocaleDateString("vi-VN")}</small></div><div className="admin-user-detail-buttons"><button type="button" onClick={onClose}><MaterialIcon name="tune" size={15} /> Đổi trạng thái</button></div></div>
      <div className="admin-user-detail-stats"><article><span>▤　Lượt đăng bài đã dùng</span><strong>{extra.posts}<small> lượt đăng còn lại theo chính sách</small></strong><b>◉ Được phép tạo bài đăng bán mới</b></article><article><span>↗　Lượt đẩy bài khả dụng</span><strong>{extra.boosts}<small> lượt đẩy tin còn lại</small></strong><b>Áp dụng ưu tiên đăng bán</b></article></div>
      <div className="admin-user-detail-grid"><section className="admin-user-detail-panel"><h3>♙　Thông tin cá nhân &amp; Liên hệ</h3><div className="admin-user-detail-person"><div className="admin-user-detail-avatar">{user.hoTen.split(/\s+/).slice(-1)[0].slice(0, 1)}</div><div><strong>{user.hoTen}</strong><span>{user.email}</span><span>{user.soDienThoai ?? "Chưa cập nhật số điện thoại"}</span></div></div><div className="admin-user-detail-fields"><Field label="Họ và tên" value={user.hoTen}/><Field label="Giới tính" value={extra.gender}/><Field label="Ngày sinh" value={extra.birthDate}/><Field label="Số điện thoại" value={user.soDienThoai ?? ""}/><Field label="Địa chỉ email" value={user.email}/><Field label="Tỉnh / Thành phố" value={extra.city}/><Field label="Phường / Xã" value={extra.district}/><Field label="CCCD đã xác thực" value={extra.cccd}/></div></section>
        <div className="admin-user-detail-side"><section className="admin-user-detail-panel"><h3>♧　Phân quyền &amp; Tài khoản</h3><Field label="Mã ID người dùng" value={`#USR-${user.id}`}/><Field label="Trạng thái tài khoản" value={active ? "HOẠT ĐỘNG" : user.trangThai}/><Field label="Thời điểm tạo tài khoản" value={new Date(user.ngayTao).toLocaleString("vi-VN")}/><div className="admin-user-detail-role-list"><small>Danh sách vai trò</small>{user.roles.map((role) => <span key={role}>◆　{role}</span>)}</div></section><section className="admin-user-detail-panel"><h3>♙　Bảo mật &amp; Xác thực</h3><Field label="Xác thực số điện thoại" value={extra.phoneVerified ? "Đã xác thực" : "Chưa xác thực"}/><Field label="Xác thực email" value="Đã đăng ký"/><Field label="Thông tin bảo mật" value="Được bảo vệ bởi hệ thống"/></section></div>
      </div>
      <footer className="admin-user-detail-footer"><span>Hồ sơ chi tiết · Dữ liệu được đồng bộ từ tài khoản người dùng</span><button type="button" onClick={onClose}>Đóng hồ sơ</button></footer>
    </section>
  </div>, document.body);
}
