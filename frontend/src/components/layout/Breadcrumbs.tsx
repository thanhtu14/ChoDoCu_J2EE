import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import MaterialIcon from "../common/MaterialIcon";
import { useBreadcrumbLabels } from "../../hooks/useBreadcrumbLabel";

interface Segment {
  label: string;
  /** Trang đích khi bấm vào; bỏ trống nếu đoạn này không có trang riêng. */
  to?: string;
}

const SEGMENTS: Record<string, Segment> = {
  "tai-khoan": { label: "Tài khoản" },
  "ho-so": { label: "Hồ sơ của tôi", to: "/ho-so" },
  "quan-ly-tin": { label: "Quản lý tin đăng", to: "/quan-ly-tin" },
  "tim-kiem": { label: "Tìm kiếm", to: "/tim-kiem" },
  "bai-dang": { label: "Bài đăng", to: "/tim-kiem" },
  "dich-vu": { label: "Gói dịch vụ", to: "/dich-vu" },
  "thanh-toan": { label: "Thanh toán" },
  "dang-nhap": { label: "Đăng nhập", to: "/dang-nhap" },
  "dang-ky": { label: "Đăng ký", to: "/dang-ky" },
  "dang-bai": { label: "Đăng tin", to: "/dang-bai" },
  "yeu-thich": { label: "Tin đã lưu", to: "/yeu-thich" },
  "thong-bao": { label: "Thông báo" },
  "tin-nhan": { label: "Tin nhắn", to: "/tin-nhan" },
  "quan-tri": { label: "Quản trị", to: "/quan-tri" },
  "duyet-bai": { label: "Duyệt bài" },
  "bao-cao": { label: "Báo cáo vi phạm" },
  "danh-muc": { label: "Danh mục" },
  banner: { label: "Banner" },
};

/** Nhãn mặc định cho đoạn id (số) khi trang chưa báo tên, theo đoạn đứng trước nó. Không bao giờ hiện id thô. */
const ID_FALLBACK: Record<string, string> = {
  "tin-nhan": "Cuộc trò chuyện",
  "bai-dang": "Chi tiết tin",
  "thanh-toan": "Thanh toán",
};

/** Thanh đường dẫn dưới header, dựng từ URL hiện tại. Trang chủ không hiện. */
export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const dynamicLabels = useBreadcrumbLabels();
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return null;

  // Keep the package ID in the URL for data loading, but omit it from breadcrumbs.
  const breadcrumbParts = parts[0] === "thanh-toan" ? ["dich-vu", "thanh-toan"] : parts;

  const crumbs: Segment[] = breadcrumbParts.map((p, i) => {
    if (!/^\d+$/.test(p)) return SEGMENTS[p] ?? { label: p };
    const path = "/" + breadcrumbParts.slice(0, i + 1).join("/");
    const parent = breadcrumbParts[i - 1] ?? "";
    return { label: dynamicLabels.get(path) ?? ID_FALLBACK[parent] ?? "Chi tiết" };
  });

  return (
    <nav
      aria-label="Đường dẫn"
      className="w-full bg-surface-container-low py-space-xs"
    >
      <ol className="max-w-7xl mx-auto px-margin-desktop m-0 list-none flex items-center gap-space-2xs overflow-x-auto whitespace-nowrap text-on-surface-variant font-caption text-caption">
        <li className="flex items-center gap-space-2xs">
          <Link
            to="/"
            className="flex items-center gap-space-2xs text-on-surface-variant hover:text-primary no-underline hover:no-underline transition-colors"
          >
            <MaterialIcon
              name="home"
              size={16}
              className="text-primary"
            />
            <span>Chợ Đồ Cũ</span>
          </Link>
        </li>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={i}>
              <li aria-hidden="true">/</li>
              <li className="min-w-0">
                {last || !c.to ? (
                  <span
                    className={`inline-block max-w-[16rem] truncate align-bottom ${
                      last ? "text-on-surface font-caption-bold text-caption-bold" : ""
                    }`}
                    title={c.label}
                    aria-current={last ? "page" : undefined}
                  >
                    {c.label}
                  </span>
                ) : (
                  <Link
                    to={c.to}
                    className="text-on-surface-variant hover:text-primary no-underline hover:no-underline transition-colors"
                  >
                    {c.label}
                  </Link>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
