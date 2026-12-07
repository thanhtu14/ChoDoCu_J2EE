import { useState } from "react";
import { baoCaoApi } from "../../api/baoCao";
import { baiDangApi, type AdminBaiDangItem } from "../../api/baiDang";
import Icon from "../../components/common/Icon";
import Pagination from "../../components/common/Pagination";
import { Empty, ErrorBox } from "../../components/common/State";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import AdminRefreshButton from "../../components/admin/AdminRefreshButton";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { getErrorMessage } from "../../utils/error";
import { formatDateTime, formatPrice } from "../../utils/format";
import type { BaoCao } from "../../types";

const FILTERS = [
  { value: "", label: "Tất cả báo cáo" },
  { value: "ChoXuLy", label: "Chờ xử lý" },
  { value: "DaXuLy", label: "Đã xử lý" },
];
const REPORT_STATUS: Record<string, string> = { ChoXuLy: "Chờ xử lý", DaXuLy: "Đã xử lý", BoQua: "Đã xử lý", TuChoi: "Đã xử lý" };
const POST_STATUS: Record<string, string> = { ChoDuyet: "Chờ duyệt", DaDuyet: "Đang hiển thị", TuChoi: "Bị từ chối", DaAn: "Đã ẩn" };
const POST_CLASS: Record<string, string> = { ChoDuyet: "pending", DaDuyet: "approved", TuChoi: "rejected", DaAn: "hidden" };

export default function AdminReports() {
  useDocumentTitle("Báo cáo vi phạm");
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [selectedReport, setSelectedReport] = useState<BaoCao | null>(null);
  const [post, setPost] = useState<AdminBaiDangItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [hiding, setHiding] = useState(false);
  const { data, loading, error, reload } = useFetch(
    () => baoCaoApi.danhSach(status || undefined, page, 12),
    [status, page],
  );

  const openReport = async (report: BaoCao) => {
    setSelectedReport(report);
    setPost(null);
    setDetailLoading(true);
    try {
      setPost(await baiDangApi.adminChiTiet(report.idBaiDang));
    } catch (err) {
      toast(getErrorMessage(err, "Không tải được bài đăng bị báo cáo."), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handle = async (id: number) => {
    setBusyId(id);
    try {
      await baoCaoApi.xuLy(id, "DaXuLy");
      toast("Đã bỏ qua báo cáo và đánh dấu là đã xử lý.", "ok");
      setSelectedReport((current) => current?.id === id ? { ...current, trangThai: "DaXuLy" } : current);
      window.dispatchEvent(new Event("admin-reports-updated"));
      reload();
    } catch (err) {
      toast(getErrorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const hidePost = async () => {
    if (!selectedReport || selectedReport.trangThai !== "ChoXuLy" || !post || post.trangThai === "DaAn") return;
    if (!window.confirm("Ẩn bài đăng này khỏi các trang công khai? Bài viết sẽ được giữ lại trong hệ thống.")) return;
    setHiding(true);
    try {
      await baiDangApi.adminCapNhatTrangThai(post.id, "DaAn");
      setPost({ ...post, trangThai: "DaAn" });
      window.dispatchEvent(new Event("admin-posts-updated"));
      await baoCaoApi.xuLy(selectedReport.id, "DaXuLy");
      setSelectedReport({ ...selectedReport, trangThai: "DaXuLy" });
      window.dispatchEvent(new Event("admin-reports-updated"));
      toast("Đã ẩn bài đăng và đánh dấu báo cáo đã xử lý.", "ok");
      reload();
    } catch (err) {
      toast(getErrorMessage(err, "Chưa thể ẩn bài đăng."), "error");
      try { setPost(await baiDangApi.adminChiTiet(selectedReport.idBaiDang)); } catch { /* Keep the last loaded detail visible. */ }
    } finally {
      setHiding(false);
    }
  };

  if (loading && !data) return <AdminPageSkeleton variant="table" />;

  return (
    <section className="admin-reports-page">
      <header className="admin-reports-heading">
        <div><span className="admin-reports-eyebrow">TRUNG TÂM KIỂM DUYỆT</span><h1>Báo cáo vi phạm</h1><p>Rà soát nội dung được báo cáo, kiểm tra bài đăng và xử lý vi phạm.</p></div>
        <AdminRefreshButton />
      </header>

      <section className="admin-reports-guide"><span><Icon name="flag" size={19}/></span><div><strong>Quy trình xử lý báo cáo</strong><p>Mở báo cáo để xem nội dung tin đăng. Nếu xác nhận vi phạm, chọn <b>Ẩn bài đăng</b>; trạng thái báo cáo sẽ tự chuyển thành đã xử lý.</p></div></section>

      <section className="admin-reports-panel">
        <div className="admin-reports-toolbar"><div><h2>Danh sách báo cáo</h2><p>{data?.totalCount ?? 0} báo cáo trong hệ thống</p></div><label className="admin-reports-filter"><span>Trạng thái</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>{FILTERS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label></div>

        {error ? <ErrorBox message={error} onRetry={reload} /> : !data || data.items.length === 0 ? <Empty title="Không có báo cáo nào" /> : (
          <>
            <div className="admin-reports-table-wrap"><table className="admin-reports-table"><thead><tr><th>BÀI ĐĂNG BỊ BÁO CÁO</th><th>NGƯỜI BÁO CÁO</th><th>LÝ DO</th><th>THỜI GIAN</th><th>TRẠNG THÁI</th><th>KIỂM TRA</th></tr></thead><tbody>
              {data.items.map((report) => <tr key={report.id}>
                <td><button type="button" className="admin-report-post-link" onClick={() => void openReport(report)}><span className="admin-report-post-icon"><Icon name="image" size={17}/></span><span><strong>{report.tieuDeBaiDang || `Tin đăng #${report.idBaiDang}`}</strong><small>Mã tin #{report.idBaiDang} · Báo cáo #{report.id}</small></span></button></td>
                <td><span className="admin-report-user"><i>{report.tenNguoiBaoCao.slice(0, 1).toLocaleUpperCase("vi")}</i>{report.tenNguoiBaoCao}</span></td>
                <td><span className="admin-report-reason">{report.noiDung || "Không có nội dung mô tả"}</span></td>
                <td className="admin-report-date">{formatDateTime(report.ngayTao)}</td>
                <td><span className={`admin-report-state state-${report.trangThai.toLowerCase()}`}><i/>{REPORT_STATUS[report.trangThai] ?? report.trangThai}</span></td>
                <td><button type="button" className="admin-report-review" onClick={() => void openReport(report)}><Icon name="search" size={15}/> Xem bài</button></td>
              </tr>)}
            </tbody></table></div>
            <footer className="admin-reports-footer"><span>Hiển thị {(page - 1) * 12 + 1}–{Math.min(page * 12, data.totalCount)} trên {data.totalCount} báo cáo</span><Pagination page={data.page} totalPages={data.totalPages} onChange={setPage}/></footer>
          </>
        )}
      </section>

      {selectedReport && <div className="admin-report-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !hiding) setSelectedReport(null); }}><section className="admin-report-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-report-title">
        <header><div><span>BÁO CÁO #{selectedReport.id} · TIN #{selectedReport.idBaiDang}</span><h2 id="admin-report-title">Kiểm tra nội dung bị báo cáo</h2></div><button type="button" aria-label="Đóng" onClick={() => setSelectedReport(null)}><Icon name="x"/></button></header>
        <div className="admin-report-dialog-body">
          <section className="admin-report-summary"><div><span className="admin-report-label">LÝ DO BÁO CÁO</span><p>{selectedReport.noiDung || "Người dùng không cung cấp mô tả."}</p></div><footer><span>Người gửi <b>{selectedReport.tenNguoiBaoCao}</b></span><span>{formatDateTime(selectedReport.ngayTao)}</span><span className={`admin-report-state state-${selectedReport.trangThai.toLowerCase()}`}><i/>{REPORT_STATUS[selectedReport.trangThai] ?? selectedReport.trangThai}</span></footer></section>
          {detailLoading ? <div className="admin-report-loading"><i/>Đang tải bài đăng…</div> : post ? <section className="admin-report-post-detail"><div className="admin-report-post-cover">{post.anhDaiDien ? <img src={post.anhDaiDien} alt={post.tieuDe}/> : <span><Icon name="image" size={28}/></span>}<span className={`admin-post-status status-${POST_CLASS[post.trangThai] ?? "hidden"}`}><i/>{POST_STATUS[post.trangThai] ?? post.trangThai}</span></div><div className="admin-report-post-content"><span className="admin-report-label">NỘI DUNG BÀI ĐĂNG · {post.maTin || `#${post.id}`}</span><h3>{post.tieuDe}</h3><strong className="admin-report-price">{formatPrice(post.giaTien)}</strong><p>{post.noiDung || post.moTa || "Bài đăng chưa có mô tả."}</p><dl><div><dt>Người đăng</dt><dd>{post.tenNguoiDang}</dd></div><div><dt>Danh mục</dt><dd>{post.tenDanhMuc}</dd></div><div><dt>Khu vực</dt><dd>{post.diaChi}</dd></div><div><dt>Liên hệ</dt><dd>{post.soDienThoaiLienHe || "Chưa cung cấp"}</dd></div><div><dt>Ngày đăng</dt><dd>{formatDateTime(post.ngayDang)}</dd></div></dl></div></section> : <div className="admin-report-load-error">Không tải được nội dung bài đăng. Hãy đóng và thử mở báo cáo lại.</div>}
        </div>
        <footer className="admin-report-dialog-actions"><button type="button" className="detail-secondary" onClick={() => setSelectedReport(null)} disabled={hiding || busyId === selectedReport.id}>Đóng</button>{selectedReport.trangThai === "ChoXuLy" && post && post.trangThai !== "DaAn" && <button type="button" className="admin-report-hide" onClick={() => void hidePost()} disabled={hiding || detailLoading || busyId === selectedReport.id}><Icon name="visibility_off" size={16}/>{hiding ? "Đang ẩn bài…" : "Xác nhận vi phạm · Ẩn bài đăng"}</button>}{post?.trangThai === "DaAn" && <span className="admin-report-hidden-note"><Icon name="check" size={16}/>Bài đăng đã ẩn</span>}{selectedReport.trangThai === "ChoXuLy" && <button type="button" className="admin-report-ignore" onClick={() => void handle(selectedReport.id)} disabled={busyId === selectedReport.id || detailLoading || !post}>{busyId === selectedReport.id ? "Đang lưu…" : post?.trangThai === "DaAn" ? "Đánh dấu đã xử lý" : "Bỏ qua · Đánh dấu đã xử lý"}</button>}</footer>
      </section></div>}
    </section>
  );
}
