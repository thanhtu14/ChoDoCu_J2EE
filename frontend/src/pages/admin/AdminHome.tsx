import { Link } from "react-router-dom";
import Icon from "../../components/common/Icon";
import { ErrorBox } from "../../components/common/State";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { useAuth } from "../../contexts/AuthContext";
import { adminDashboardApi } from "../../api/quanTri";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import AdminRefreshButton from "../../components/admin/AdminRefreshButton";
import { formatDateTime, formatPrice, timeAgo } from "../../utils/format";
import { useState } from "react";

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
const categoryColors = ["#ff681e", "#e8a000", "#0c8359", "#ffae85"];

export default function AdminHome() {
  useDocumentTitle("Dashboard quản trị");
  const { user } = useAuth();
  const [period, setPeriod] = useState<"week" | "month" | "year">("week");
  const [hoveredCategory, setHoveredCategory] = useState<number | null>(null);
  const { data, loading, error, reload } = useFetch(async () => {
    const now = new Date();
    const fromDate = period === "week"
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
      : period === "month"
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : new Date(now.getFullYear(), 0, 1);
    const toDate = period === "week"
      ? new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + 6)
      : period === "month"
        ? new Date(now.getFullYear(), now.getMonth() + 1, 0)
        : new Date(now.getFullYear(), 11, 31);
    const range = { from: localDateKey(fromDate), to: localDateKey(toDate) };
    const [posts, postMonthly, categories, users, userMonthly, payments, reports] = await Promise.all([
      adminDashboardApi.posts(range), adminDashboardApi.postMonthly(12), adminDashboardApi.categories(),
      adminDashboardApi.users(range), adminDashboardApi.userMonthly(12), adminDashboardApi.payments(range), adminDashboardApi.reports(4),
    ]);
    return { posts, postMonthly, categories, users, userMonthly, payments, reports };
  }, [period]);

  if (loading && !data) return <AdminPageSkeleton variant="dashboard" />;
  if (error || !data) return <ErrorBox message={error ?? "Không tải được dữ liệu dashboard."} onRetry={reload} />;

  const categories: [string, number][] = data.categories.categories.map((item: any) => [item.tenDanhMuc, item.count]);
  const donutCircumference = 2 * Math.PI * 44;
  let donutCursor = 0;
  const donutSegments = categories.map(([name, count], i) => {
    const length = count / Math.max(1, data.categories.totalPosts) * donutCircumference;
    const segment = { name, count, color: categoryColors[i % categoryColors.length], length, offset: donutCursor };
    donutCursor += length;
    return segment;
  });
  const activeCategory = hoveredCategory === null ? null : donutSegments[hoveredCategory];
  const recentReports = data.reports.recentReports;
  const pending = data.reports.pendingCount;
  const monthlyActivity = data.postMonthly.map((post: any, index: number) => ({
    month: `T${Number(post.month.slice(5))}`, posts: post.posts,
    userRegistrations: data.userMonthly[index]?.count ?? 0,
  }));
  const chartMax = Math.max(300, Math.ceil(Math.max(...monthlyActivity.flatMap((item) => [item.userRegistrations, item.posts])) / 300) * 300);
  const chartPlotHeight = 232;
  const chartY = (value: number) => chartPlotHeight * (1 - value / chartMax);
  // Each SVG series follows the center of its own bar in every month pair.
  const monthCenterX = (index: number) => ((index + 0.5) / monthlyActivity.length) * 1200;
  const userX = (index: number) => monthCenterX(index) - 9;
  const postX = (index: number) => monthCenterX(index) + 9;
  const userLine = monthlyActivity.map((item, index) => `${userX(index)},${chartY(item.userRegistrations)}`).join(" ");
  const postLine = monthlyActivity.map((item, index) => `${postX(index)},${chartY(item.posts)}`).join(" ");

  return <div className="admin-dashboard">
    <div className="admin-dashboard-heading">
      <div><div className="admin-version"><span>HỆ THỐNG V2.4</span><i /> <b className="admin-sample-badge">DỮ LIỆU THẬT · ĐỒNG BỘ API</b></div><h1>Dashboard Admin Chợ Đồ Cũ</h1><p>Theo dõi người dùng, bài đăng và hoạt động kiểm duyệt trên sàn.</p></div>
      <div className="admin-dashboard-tools"><div className="admin-date-filter" role="group" aria-label="Lọc dữ liệu theo kỳ"><button type="button" className={period === "week" ? "is-active" : ""} aria-pressed={period === "week"} onClick={() => setPeriod("week")}>Tuần</button><button type="button" className={period === "month" ? "is-active" : ""} aria-pressed={period === "month"} onClick={() => setPeriod("month")}>Tháng</button><button type="button" className={period === "year" ? "is-active" : ""} aria-pressed={period === "year"} onClick={() => setPeriod("year")}>Năm</button></div><AdminRefreshButton/></div>
    </div>

    <section className="admin-kpis" aria-label="Chỉ số tổng quan">
      <article className="admin-kpi kpi-orange"><div><span className="kpi-label">Doanh thu {period === "week" ? "tuần" : period === "month" ? "tháng" : "năm"}</span><i><Icon name="tag" size={17} /></i></div><strong className="admin-kpi-value" key={`${data.payments.revenue}-${data.payments.revenueChangePercent}`}>{Number(data.payments.revenue).toLocaleString("vi-VN")} đ</strong><small><b>{data.payments.revenueChangePercent >= 0 ? "↗ +" : "↘ "}{data.payments.revenueChangePercent}%</b> so với kỳ trước</small></article>
      <article className="admin-kpi kpi-green"><div><span className="kpi-label">Bài đăng được duyệt</span><i><Icon name="image" size={17} /></i></div><strong className="admin-kpi-value" key={`${data.posts.currentPeriod}-${data.posts.changePercent}`}>{data.posts.currentPeriod.toLocaleString("vi-VN")}</strong><small><b>{data.posts.changePercent >= 0 ? "↗ +" : "↘ "}{data.posts.changePercent}%</b> so với kỳ trước</small></article>
      <article className="admin-kpi kpi-gold"><div><span className="kpi-label">Người dùng mới</span><i><Icon name="user" size={17} /></i></div><strong className="admin-kpi-value" key={`${data.users.currentPeriod}-${data.users.changePercent}`}>{data.users.currentPeriod.toLocaleString("vi-VN")}</strong><small><b>{data.users.changePercent >= 0 ? "↗ +" : "↘ "}{data.users.changePercent}%</b> so với kỳ trước</small></article>
      <article className="admin-kpi kpi-rose"><div><span className="kpi-label">Giao dịch thành công</span><i><Icon name="check" size={17} /></i></div><strong className="admin-kpi-value" key={data.payments.successfulTransactions}>{data.payments.successfulTransactions.toLocaleString("vi-VN")}</strong><small>Trong {period === "week" ? "tuần" : period === "month" ? "tháng" : "năm"} này</small></article>
    </section>

    <section className="admin-dash-grid admin-dash-grid-top">
      <article className="admin-dash-card admin-trend-card">
        <header><div><h2>Người dùng đăng ký &amp; bài đăng theo tháng</h2><p>Số lượng phát sinh trong 12 tháng gần nhất · Đơn vị: lượt</p></div><div className="admin-chart-legends"><span><i className="legend-user" /> Người dùng đăng ký</span><span><i className="legend-post" /> Bài đăng</span></div></header>
        {monthlyActivity.length ? <div className="admin-post-chart admin-monthly-chart" aria-label="Biểu đồ số người dùng đăng ký và bài đăng theo 12 tháng">
          <div className="chart-y-labels">{Array.from({ length: Math.floor(chartMax / 300) + 1 }, (_, index) => chartMax - index * 300).map((tick) => <span key={tick}>{tick.toLocaleString("vi-VN")}</span>)}</div>
          <div className="chart-plot"><div className="chart-gridlines">{Array.from({ length: Math.floor(chartMax / 300) + 1 }, (_, index) => <i key={index} />)}</div><div className="chart-bars">{monthlyActivity.map((item) => <div className="chart-month" key={item.month} title={`${item.month}: ${item.userRegistrations} người dùng, ${item.posts} bài đăng`}><span className="chart-month-bars"><i className="chart-user-bar" style={{ height: `${item.userRegistrations / chartMax * 100}%` }} /><i className="chart-post-bar" style={{ height: `${item.posts / chartMax * 100}%` }} /></span><small>{item.month}</small></div>)}</div><svg className="chart-lines" viewBox={`0 0 1200 ${chartPlotHeight}`} preserveAspectRatio="none" aria-hidden="true"><polyline className="chart-line-user" points={userLine} /><polyline className="chart-line-post" points={postLine} />{monthlyActivity.map((item, index) => <g key={item.month}><circle className="chart-dot-user" cx={userX(index)} cy={chartY(item.userRegistrations)} r="3" /><circle className="chart-dot-post" cx={postX(index)} cy={chartY(item.posts)} r="3" /></g>)}</svg></div>
        </div> : <div className="admin-empty-chart">Chưa có dữ liệu theo tháng.</div>}
      </article>
      <article className="admin-dash-card admin-category-card">
        <header><div><h2>Phân bổ danh mục chính</h2><p>Tỷ trọng trên toàn bộ bài đăng đã duyệt</p></div><Icon name="grid" size={17} /></header>
        <div className="admin-donut-wrap">
          <div className="admin-donut" onMouseLeave={() => setHoveredCategory(null)}>
            <svg viewBox="0 0 120 120" role="img" aria-label="Tỷ lệ bài đăng đã duyệt theo danh mục chính">
              {donutSegments.map((segment, i) => <circle key={segment.name} cx="60" cy="60" r="44" fill="none" stroke={segment.color} strokeWidth={hoveredCategory === i ? 30 : 27} strokeDasharray={`${segment.length} ${donutCircumference - segment.length}`} strokeDashoffset={-segment.offset} transform="rotate(-90 60 60)" className="admin-donut-segment" style={{ "--segment-length": segment.length, "--segment-gap": donutCircumference - segment.length, "--donut-circumference": donutCircumference, animationDelay: `${i * 65}ms` } as React.CSSProperties} onMouseEnter={() => setHoveredCategory(i)}><title>{segment.name}: {segment.count.toLocaleString("vi-VN")} bài viết</title></circle>)}
            </svg>
            <div className={activeCategory ? "is-hovered" : ""} aria-live="polite">{activeCategory ? <><strong>{activeCategory.count.toLocaleString("vi-VN")}</strong><span>{activeCategory.name}</span></> : <><strong>{data.categories.totalPosts.toLocaleString("vi-VN")}</strong><span>Bài đã duyệt</span></>}</div>
          </div>
        </div>
        <ul className="admin-category-legend">{categories.map(([name, count], i) => <li key={name} className={hoveredCategory === i ? "is-hovered" : ""} onMouseEnter={() => setHoveredCategory(i)} onMouseLeave={() => setHoveredCategory(null)}><i style={{ background: categoryColors[i % categoryColors.length] }} /><span>{name}</span><b>{Math.round(count / Math.max(1, data.categories.totalPosts) * 100)}%</b></li>)}{!categories.length && <li>Chưa có dữ liệu danh mục.</li>}</ul>
        <Link className="admin-card-link" to="/quan-tri/danh-muc">Quản lý danh mục <Icon name="right" size={15} /></Link>
      </article>
    </section>

    <section className="admin-dash-grid admin-dash-grid-bottom">
      <article className="admin-dash-card admin-transactions-card"><header><div><h2>Bài đăng gần đây</h2><p>Các tin đăng mới nhất trên sàn</p></div><Link to="/quan-tri/duyet-bai">Mở kiểm duyệt</Link></header>
        <div className="admin-recent-list">{data.posts.recentPosts.map((post: any, i: number) => <div className="admin-recent-row" key={post.id}><span className={`admin-row-index row-index-${i}`}>{i + 1}</span><div className="admin-row-content"><strong>{post.tieuDe}</strong><small>{post.tenDanhMuc} · {post.tenNguoiDang} · {timeAgo(post.ngayDang)}</small></div><b>{formatPrice(post.giaTien)}</b></div>)}{!data.posts.recentPosts.length && <p className="admin-no-rows">Chưa có bài đăng.</p>}</div>
        <Link className="admin-card-link" to="/quan-tri/duyet-bai">Mở trang kiểm duyệt <Icon name="right" size={15} /></Link>
      </article>
      <article className="admin-dash-card admin-activity-card"><header><div><h2>Hoạt động kiểm duyệt</h2><p>Báo cáo mới nhất cần theo dõi</p></div><span className={pending ? "admin-live-dot" : "admin-no-pending"}>{pending ? `${pending} chờ xử lý` : "Đã cập nhật"}</span></header>
        <div className="admin-activity-list">{recentReports.map((report: any, i: number) => <Link to="/quan-tri/bao-cao" className="admin-activity-row" key={report.id}><span className={`activity-icon activity-${i}`}><Icon name={report.trangThai === "ChoXuLy" ? "flag" : "check"} size={16} /></span><span><strong>{report.tieuDeBaiDang || `Báo cáo tin #${report.idBaiDang}`}</strong><small>{report.tenNguoiBaoCao} · {timeAgo(report.ngayTao)}</small></span><b className={report.trangThai === "ChoXuLy" ? "activity-pending" : "activity-done"}>{report.trangThai === "ChoXuLy" ? "Chờ xử lý" : "Đã xử lý"}</b></Link>)}{!recentReports.length && <p className="admin-no-rows">Chưa có báo cáo vi phạm.</p>}</div>
        <div className="admin-activity-footer"><span>{pending} báo cáo đang chờ xử lý</span><Link to="/quan-tri/bao-cao">Xem báo cáo <Icon name="right" size={14} /></Link></div>
      </article>
    </section>
    <p className="admin-data-caption">Dữ liệu đồng bộ từ hệ thống · {formatDateTime(new Date().toISOString())}</p>
  </div>;
}
