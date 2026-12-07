import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Icon, { type IconName } from "../common/Icon";
import AdminPageSkeleton from "../admin/AdminPageSkeleton";
import { adminDashboardApi } from "../../api/quanTri";
import { baiDangApi } from "../../api/baiDang";

interface Item { to: string; label: string; icon: IconName; adminOnly?: boolean; permission?: string; end?: boolean; badge?: string; }
const items: Item[] = [
  { to: "/quan-tri", label: "Dashboard", icon: "grid", end: true },
  { to: "/quan-tri/duyet-bai", label: "Bài đăng", icon: "image", permission: "BaiDang.Duyet" },
  { to: "/quan-tri/goi-dich-vu", label: "Gói dịch vụ", icon: "tag", permission: "DichVu.QuanLy" },
  { to: "/quan-tri/giao-dich-thanh-toan", label: "Giao dịch & Thanh toán", icon: "wallet", adminOnly: true },
  { to: "/quan-tri/nguoi-dung", label: "Người dùng", icon: "user", permission: "NguoiDung.Xem" },
  { to: "/quan-tri/danh-muc", label: "Danh mục", icon: "tag", permission: "DanhMuc.QuanLy" },
  { to: "/quan-tri/banner", label: "Banner", icon: "image", permission: "Banner.QuanLy" },
  { to: "/quan-tri/bao-cao", label: "Báo cáo", icon: "flag", permission: "BaoCao.XuLy" },
  { to: "/quan-tri/vai-tro", label: "Phân quyền", icon: "shield", adminOnly: true },
];

export default function AdminLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const profileMenu = useRef<HTMLDetailsElement>(null);
  const themeMenu = useRef<HTMLDetailsElement>(null);
  const themeCloseTimer = useRef<number | null>(null);
  const [query, setQuery] = useState("");
  type AdminTheme = "classic" | "slate" | "cream";
  const [theme, setTheme] = useState<AdminTheme>(() => {
    const saved = window.localStorage.getItem("chodocu-admin-theme");
    return saved === "slate" || saved === "cream" ? saved : "classic";
  });
  const [routeLoading, setRouteLoading] = useState(true);
  const [contentVersion, setContentVersion] = useState(0);
  const [pendingReports, setPendingReports] = useState(0);
  const [pendingPosts, setPendingPosts] = useState(0);
  const refreshContent = useCallback(() => {
    setContentVersion((version) => version + 1);
    setRouteLoading(true);
    window.setTimeout(() => setRouteLoading(false), 420);
  }, []);
  const permissions = user?.permissions ?? [];
  const canReviewReports = isAdmin || permissions.includes("BaoCao.XuLy");
  const canReviewPosts = isAdmin || permissions.includes("BaiDang.Duyet");
  const visibleItems = useMemo(() => items.filter((item) => isAdmin || (!item.adminOnly && (item.permission ? permissions.includes(item.permission) : item.to === "/quan-tri" && user?.role === "Moderator"))), [isAdmin, permissions, user?.role]);
  const primaryItems = visibleItems.filter((item) => item.to !== "/quan-tri/vai-tro");
  const settingsItems = visibleItems.filter((item) => item.to === "/quan-tri/vai-tro");
  const path = location.pathname;
  const skeletonVariant = path.endsWith("nguoi-dung") ? "users"
    : path.endsWith("danh-muc") ? "categories"
      : path.endsWith("goi-dich-vu") ? "services"
        : path.endsWith("giao-dich-thanh-toan") ? "transactions"
            : path.endsWith("banner") ? "banners"
              : path.endsWith("vai-tro") ? "form"
                : path.endsWith("duyet-bai") || path.endsWith("bao-cao") ? "table"
              : "dashboard";

  useLayoutEffect(() => {
    setRouteLoading(true);
    const timer = window.setTimeout(() => setRouteLoading(false), 500);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (!isAdmin && location.pathname === "/quan-tri") {
      const firstTask = primaryItems.find((item) => item.to !== "/quan-tri");
      if (firstTask) navigate(firstTask.to, { replace: true });
    }
  }, [isAdmin, location.pathname, navigate, primaryItems]);

  useEffect(() => {
    profileMenu.current?.removeAttribute("open");
  }, [location.pathname]);
  useEffect(() => {
    window.localStorage.setItem("chodocu-admin-theme", theme);
  }, [theme]);
  useEffect(() => {
    if (!canReviewReports) return;
    let active = true;
    const loadPendingReports = () => {
      void adminDashboardApi.reports(1).then((result) => {
        if (active) setPendingReports(Number(result.pendingCount) || 0);
      }).catch(() => { /* Keep the last successful count if the API is temporarily unavailable. */ });
    };
    loadPendingReports();
    const interval = window.setInterval(loadPendingReports, 60_000);
    window.addEventListener("admin-reports-updated", loadPendingReports);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("admin-reports-updated", loadPendingReports);
    };
  }, [canReviewReports, location.pathname]);
  useEffect(() => {
    if (!canReviewPosts) return;
    let active = true;
    const loadPendingPosts = () => {
      void baiDangApi.adminThongKe().then((result) => {
        if (active) setPendingPosts(Number(result.pending) || 0);
      }).catch(() => { /* Keep the last successful count if the API is temporarily unavailable. */ });
    };
    loadPendingPosts();
    const interval = window.setInterval(loadPendingPosts, 60_000);
    window.addEventListener("admin-posts-updated", loadPendingPosts);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("admin-posts-updated", loadPendingPosts);
    };
  }, [canReviewPosts, location.pathname]);
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (profileMenu.current && !profileMenu.current.contains(event.target as Node)) profileMenu.current.removeAttribute("open");
      if (themeMenu.current && !themeMenu.current.contains(event.target as Node)) themeMenu.current.removeAttribute("open");
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);
  useEffect(() => () => {
    if (themeCloseTimer.current !== null) window.clearTimeout(themeCloseTimer.current);
  }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") themeMenu.current?.removeAttribute("open");
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="admin-shell" data-theme={theme}>
      <header className="admin-topbar">
        <Link to="/" className="admin-brand"><span><Icon name="tag" size={18} /></span><strong>CHỢ ĐỒ CŨ<small>ADMIN PORTAL</small></strong></Link>
        <label className="admin-search"><Icon name="search" size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm kiếm theo mã tin, người đăng, SĐT, email..." /></label>
        <div className="admin-top-actions">
          <details className="admin-theme-picker" ref={themeMenu} onMouseEnter={() => { if (themeCloseTimer.current !== null) window.clearTimeout(themeCloseTimer.current); themeMenu.current?.setAttribute("open", ""); }} onMouseLeave={() => { themeCloseTimer.current = window.setTimeout(() => themeMenu.current?.removeAttribute("open"), 200); }}>
            <summary aria-label="Chọn màu giao diện" title="Màu giao diện"><span className="admin-theme-swatches"><i/><i/><i/></span></summary>
            <div className="admin-theme-menu" role="group" aria-label="Chọn giao diện quản trị">
              <strong>Màu giao diện</strong>
              <button type="button" className={theme === "classic" ? "is-selected" : ""} aria-pressed={theme === "classic"} onClick={() => { setTheme("classic"); themeMenu.current?.removeAttribute("open"); }}><span className="admin-theme-preview theme-classic"><i/><i/></span><span><b>Light Mode</b><small>Giao diện sáng mặc định</small></span><em>{theme === "classic" ? "✓" : ""}</em></button>
              <button type="button" className={theme === "slate" ? "is-selected" : ""} aria-pressed={theme === "slate"} onClick={() => { setTheme("slate"); themeMenu.current?.removeAttribute("open"); }}><span className="admin-theme-preview theme-slate"><i/><i/></span><span><b>Dark Mode</b><small>Cam trên nền xanh Slate</small></span><em>{theme === "slate" ? "✓" : ""}</em></button>
              <button type="button" className={theme === "cream" ? "is-selected" : ""} aria-pressed={theme === "cream"} onClick={() => { setTheme("cream"); themeMenu.current?.removeAttribute("open"); }}><span className="admin-theme-preview theme-cream"><i/><i/></span><span><b>Warm Mode</b><small>Cam ấm trên nền kem</small></span><em>{theme === "cream" ? "✓" : ""}</em></button>
            </div>
          </details>
          <details className="admin-profile-menu" ref={profileMenu}>
            <summary className="admin-user" aria-label="Mở menu quản trị">
              <span>{user?.hoTen?.trim().charAt(0).toUpperCase() ?? "A"}</span>
              <strong>{user?.hoTen ?? "Quản trị viên"}<small>{isAdmin ? "Quản trị viên" : user?.role ?? "Nhân viên"}</small></strong>
              <Icon name="right" size={14} />
            </summary>
            <div className="admin-profile-dropdown">
              <div className="admin-profile-heading"><strong>{user?.hoTen ?? "Quản trị viên"}</strong><span>{isAdmin ? "Quản trị viên" : user?.role ?? "Nhân viên"}</span></div>
              <Link to="/quan-tri/ho-so" className="admin-profile-item"><Icon name="user" size={18} />Hồ sơ admin</Link>
              {isAdmin && <Link to="/quan-tri/nguoi-dung" className="admin-profile-item"><Icon name="plus" size={18} />Tạo tài khoản mới</Link>}
              <button type="button" className="admin-profile-item" onClick={() => { logout(); navigate("/dang-nhap-quan-tri", { replace: true }); }}><Icon name="logout" size={18} />Đăng xuất</button>
            </div>
          </details>
        </div>
      </header>
      <aside className="admin-sidebar">
        <p className="admin-sidebar-label">QUẢN TRỊ HỆ THỐNG</p>
        <nav aria-label="Quản trị">
          {primaryItems.map((item) => <NavLink key={item.to + item.label} to={item.to} end={item.end} className={({ isActive }) => isActive ? "is-active" : ""}><Icon name={item.icon} size={17} /><span>{item.label}</span>{item.to === "/quan-tri/duyet-bai" ? pendingPosts > 0 && <small className="admin-report-count admin-post-count" aria-label={`${pendingPosts} bài đăng chờ duyệt`}>{pendingPosts > 99 ? "99+" : pendingPosts}</small> : item.to === "/quan-tri/bao-cao" ? pendingReports > 0 && <small className="admin-report-count" aria-label={`${pendingReports} báo cáo chờ xử lý`}>{pendingReports > 99 ? "99+" : pendingReports}</small> : item.badge && <small>{item.badge}</small>}</NavLink>)}
        </nav>
        {settingsItems.length > 0 && <><p className="admin-sidebar-label admin-sidebar-subhead">Phân quyền</p><nav aria-label="Phân quyền">{settingsItems.map((item) => <NavLink key={item.to + item.label} to={item.to} end={item.end} className={({ isActive }) => isActive ? "is-active" : ""}><Icon name={item.icon} size={17} /><span>{item.label}</span>{item.badge && <small>{item.badge}</small>}</NavLink>)}</nav></>}
        <div className="admin-sidebar-help"><Icon name="shield" size={17} /><strong>Hướng dẫn duyệt</strong><p>Kiểm tra ảnh, liên lạc và giá bán trước khi nội dung được đăng.</p></div>
      </aside>
      <main className="admin-main" aria-busy={routeLoading}>
        {routeLoading && <div className="admin-route-skeleton" role="status"><AdminPageSkeleton variant={skeletonVariant} /></div>}
        <div key={`${location.pathname}-${contentVersion}`} className={`admin-route-content${routeLoading ? " is-loading" : ""}`}>
          <Outlet context={{ refreshContent }} />
        </div>
      </main>
      <footer className="admin-footer"><span>© 2026 Chợ Đồ Cũ Việt Nam · Hệ thống Quản trị &amp; Kiểm duyệt</span><span>Nhật ký hoạt động　 Hỗ trợ 24/7</span></footer>
    </div>
  );
}
