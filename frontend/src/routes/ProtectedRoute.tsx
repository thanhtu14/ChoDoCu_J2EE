import { Navigate, Outlet, useLocation, useOutletContext } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

/** Chặn trang cần đăng nhập; truyền roles để chỉ cho đúng vai trò vào. */
export default function ProtectedRoute({ roles }: { roles?: string[] }) {
  const { user, isStaff } = useAuth();
  const location = useLocation();
  const outletContext = useOutletContext<unknown>();
  const isAdminRoute = location.pathname.startsWith("/quan-tri");

  if (!user)
    return (
      <Navigate
        to={isAdminRoute ? "/dang-nhap-quan-tri" : "/dang-nhap"}
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  if (roles && !(roles.some((role) => (user.roles ?? [user.role]).includes(role)) ||
    (roles.includes("Moderator") && isStaff)))
    return (
      <Navigate
        to="/"
        replace
      />
    );
  if (!roles && isStaff) return <Navigate to="/quan-tri" replace />;
  return <Outlet context={outletContext} />;
}
