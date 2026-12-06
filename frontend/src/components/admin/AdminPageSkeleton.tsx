type Variant = "dashboard" | "table" | "form" | "roles" | "users" | "categories" | "services" | "transactions" | "banners";
interface Props { variant?: Variant }

const Header = ({ actions = 1, subtitle = true }: { actions?: number; subtitle?: boolean }) => <div className="admin-skel-page-head"><div><i/><b/>{subtitle && <small/>}</div><span>{Array.from({ length: actions }, (_, i) => <i key={i}/>)}</span></div>;
const Stats = ({ count = 4 }: { count?: number }) => <div className="admin-skel-kpis">{Array.from({ length: count }, (_, i) => <div key={i}><i/><b/><small/></div>)}</div>;
const Toolbar = ({ count = 3 }: { count?: number }) => <div className="admin-skel-toolbar">{Array.from({ length: count }, (_, i) => <i key={i}/>)}</div>;
const TableRows = ({ rows = 7, columns = 4 }: { rows?: number; columns?: number }) => <div className={`admin-skel-table skeleton-cols-${columns}`}>{Array.from({ length: rows }, (_, row) => <div key={row}>{Array.from({ length: columns }, (_, col) => <i key={col}/>)}</div>)}</div>;

/** Skeletons mirror each admin feature's real header, KPI, filter and content layout. */
export default function AdminPageSkeleton({ variant = "dashboard" }: Props) {
  if (variant === "roles") return <div className="admin-skeleton admin-skeleton-page admin-skel-roles" role="status" aria-label="Đang tải chức năng phân quyền">
    <Header actions={1} subtitle={false}/>
    <div className="admin-skel-section-heading"><b/><small/></div>
    <TableRows rows={4} columns={4}/>
    <Toolbar count={2}/>
    <div className="admin-skel-role-editor"><div><i/><i/><i/><i/><i/></div><div className="admin-skel-form">{Array.from({ length: 6 }, (_, i) => <i key={i}/>)}</div></div>
  </div>;
  if (variant === "users") return <div className="admin-skeleton admin-skeleton-page admin-skel-users" role="status" aria-label="Đang tải danh sách người dùng">
    <Header actions={2}/><Stats/><Toolbar count={3}/><TableRows rows={8} columns={5}/>
  </div>;
  if (variant === "categories") return <div className="admin-skeleton admin-skeleton-page admin-skel-categories" role="status" aria-label="Đang tải danh mục">
    <Header actions={2}/><Stats/><div className="admin-skel-category-layout"><div><i className="admin-skel-section-title"/><Toolbar count={4}/><TableRows rows={7} columns={4}/></div><div className="admin-skel-category-form"><i/><b/><small/><i/><i/><i/><i/><i/></div></div>
  </div>;
  if (variant === "services" || variant === "transactions") return <div className={`admin-skeleton admin-skeleton-page admin-skel-${variant}`} role="status" aria-label="Đang tải dữ liệu">
    <Header actions={3}/><div className="admin-skel-section-heading"><b/><small/></div><Stats/><Toolbar count={3}/><TableRows rows={7} columns={variant === "services" ? 7 : 8}/><div className="admin-skel-secondary-panel"><i/><TableRows rows={3} columns={4}/></div>
  </div>;
  if (variant === "banners") return <div className="admin-skeleton admin-skeleton-page admin-skel-banners" role="status" aria-label="Đang tải quản lý banner">
    <Header actions={3}/>
    <section className="admin-skel-banner-section"><header><i/><small/></header><div className="admin-skel-banner-current-grid">{Array.from({ length: 2 }, (_, i) => <article key={i}><div><b/><small/></div><i/></article>)}</div></section>
    <section className="admin-skel-banner-section"><header><i/><small/></header><div className="admin-skel-banner-editors">{Array.from({ length: 2 }, (_, i) => <article key={i}><div><b/><small/></div><i/><span><b/><small/></span><small/></article>)}</div><small className="admin-skel-banner-note"/><b className="admin-skel-banner-submit"/></section>
  </div>;
  if (variant === "table") return <div className="admin-skeleton admin-skeleton-page" role="status" aria-label="Đang tải bảng dữ liệu">
    <Header/><Toolbar/><TableRows/>
  </div>;
  if (variant === "form") return <div className="admin-skeleton admin-skeleton-page" role="status" aria-label="Đang tải biểu mẫu">
    <Header actions={1}/><div className="admin-skel-form">{Array.from({ length: 8 }, (_, i) => <i key={i}/>)}</div>
  </div>;
  return <div className="admin-skeleton admin-skeleton-page" role="status" aria-label="Đang tải dashboard">
    <Header/><Stats/><div className="admin-skel-panels"><div><i/><b/><div/></div><div><i/><b/><div/></div></div><div className="admin-skel-panels admin-skel-bottom"><div><i/><b/><div/></div><div><i/><b/><div/></div></div>
  </div>;
}
