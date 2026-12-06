import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../components/common/Icon";
import AdminRefreshButton from "../../components/admin/AdminRefreshButton";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { ErrorBox } from "../../components/common/State";
import { baiDangApi, type AdminBaiDangItem, type AdminBaiDangStats } from "../../api/baiDang";
import { danhMucApi } from "../../api/danhMuc";
import { diaChiApi } from "../../api/diaChi";
import type { DanhMuc, ThanhPho, TrangThaiBaiDang } from "../../types";
import { useToast } from "../../contexts/ToastContext";
import { getErrorMessage } from "../../utils/error";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";

type StatusFilter = "TatCa" | TrangThaiBaiDang;
const statusLabels: Record<TrangThaiBaiDang, string> = {
  ChoDuyet: "Chờ duyệt", DaDuyet: "Đã duyệt", TuChoi: "Bị từ chối", DaAn: "Đã ẩn",
};
const statusClasses: Record<TrangThaiBaiDang, string> = {
  ChoDuyet: "pending", DaDuyet: "approved", TuChoi: "rejected", DaAn: "hidden",
};
const filters: { value: StatusFilter; label: string }[] = [
  { value: "TatCa", label: "Tất cả" }, { value: "ChoDuyet", label: "Chờ duyệt" },
  { value: "DaDuyet", label: "Đã duyệt" }, { value: "TuChoi", label: "Bị từ chối" },
  { value: "DaAn", label: "Đã ẩn" },
];
const money = (value: number) => value ? new Intl.NumberFormat("vi-VN").format(value) + " đ" : "Thỏa thuận";
const dateLabel = (value: string) =>
  new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

export default function AdminPosts() {
  useDocumentTitle("Quản lý bài đăng");
  const toast = useToast();
  const [filter, setFilter] = useState<StatusFilter>("TatCa");
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const [cityId, setCityId] = useState("");
  const [sort, setSort] = useState("moiNhat");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<AdminBaiDangItem | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminBaiDangItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const firstFilterRender = useRef(true);

  useEffect(() => {
    const timer = window.setTimeout(() => { setKeyword(searchInput.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const closeCategoryMenu = (event: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target as Node)) setCategoryOpen(false);
    };
    document.addEventListener("mousedown", closeCategoryMenu);
    return () => document.removeEventListener("mousedown", closeCategoryMenu);
  }, []);

  useEffect(() => {
    if (firstFilterRender.current) {
      firstFilterRender.current = false;
      return;
    }
    setFilterLoading(true);
    const timer = window.setTimeout(() => setFilterLoading(false), 360);
    return () => window.clearTimeout(timer);
  }, [filter, categoryId, cityId, keyword, sort, page, pageSize]);

  const params = {
    trangThai: filter === "TatCa" ? undefined : filter,
    idDanhMuc: categoryId ? Number(categoryId) : undefined,
    idThanhPho: cityId ? Number(cityId) : undefined,
    tuKhoa: keyword || undefined,
    sapXep: sort,
    page,
    pageSize,
  };
  const { data, loading, error, reload } = useFetch(
    () => baiDangApi.adminDanhSach(params),
    [filter, categoryId, cityId, keyword, sort, page, pageSize],
  );
  const { data: meta, loading: metaLoading, error: metaError, reload: reloadMeta } = useFetch(async () => {
    const [stats, categories, cities] = await Promise.all([
      baiDangApi.adminThongKe(), danhMucApi.cay(), diaChiApi.thanhPho(),
    ]);
    return { stats, categories, cities };
  }, []);

  useEffect(() => { setSelectedIds([]); }, [filter, categoryId, cityId, keyword, sort, page, pageSize]);

  const counts: AdminBaiDangStats = meta?.stats ?? { total: 0, pending: 0, approved: 0, rejected: 0, hidden: 0 };
  const rows = data?.items ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const selectedAll = rows.length > 0 && rows.every((post) => selectedIds.includes(post.id));
  const statusOptions = useMemo(() => Object.entries(statusLabels) as [TrangThaiBaiDang, string][], []);
  const selectedCategoryName = useMemo(() => {
    const findName = (items: DanhMuc[]): string | undefined => {
      for (const item of items) {
        if (String(item.id) === categoryId) return item.tenDanhMuc;
        const nested = findName(item.danhMucCons ?? []);
        if (nested) return nested;
      }
      return undefined;
    };
    return findName(meta?.categories ?? []);
  }, [categoryId, meta?.categories]);

  const renderCategoryTree = (items: DanhMuc[], depth = 0): React.ReactNode => items.map((item) => {
    const isTopLevel = depth === 0;
    const children = item.danhMucCons ?? [];
    return <div className="admin-post-category-tree-node" key={item.id}>
      <button type="button" role="treeitem" aria-level={depth + 1} aria-selected={!isTopLevel && String(item.id) === categoryId} className={`admin-post-category-option${isTopLevel ? " is-parent" : ""}${String(item.id) === categoryId ? " is-selected" : ""}`} style={{ "--category-depth": depth } as React.CSSProperties} disabled={isTopLevel} onClick={() => { if (isTopLevel) return; setCategoryId(String(item.id)); setPage(1); setCategoryOpen(false); }}><span className="admin-post-category-branch">{isTopLevel ? <Icon name="tag" size={15}/> : <i aria-hidden="true"/>}</span><span>{item.tenDanhMuc}</span>{isTopLevel && <small>Danh mục cha</small>}{String(item.id) === categoryId && <Icon name="check" size={15}/>}</button>
      {children.length > 0 && <div className="admin-post-category-children" role="group">{renderCategoryTree(children, depth + 1)}</div>}
    </div>;
  });

  const refreshData = () => { reload(); reloadMeta(); };
  const selectPage = (checked: boolean) => setSelectedIds(checked ? rows.map((post) => post.id) : []);
  const toggleSelected = (id: number, checked: boolean) => setSelectedIds((current) =>
    checked ? Array.from(new Set([...current, id])) : current.filter((item) => item !== id));

  const bulkUpdate = async (status: "DaDuyet" | "TuChoi") => {
    if (!selectedIds.length) return toast("Hãy chọn bài đăng cần xử lý.", "error");
    setBusy(true);
    try {
      const result = await baiDangApi.adminCapNhatHangLoat(selectedIds, status);
      toast("Đã " + (status === "DaDuyet" ? "duyệt " : "từ chối ") + result.updatedCount + " bài đăng.", "ok");
      setSelectedIds([]);
      window.dispatchEvent(new Event("admin-posts-updated"));
      refreshData();
    } catch (err) { toast(getErrorMessage(err), "error"); }
    finally { setBusy(false); }
  };

  const saveStatus = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await baiDangApi.adminCapNhatTrangThai(editing.id, editing.trangThai);
      toast("Đã cập nhật trạng thái bài đăng.", "ok");
      window.dispatchEvent(new Event("admin-posts-updated"));
      setEditing(null);
      refreshData();
    } catch (err) { toast(getErrorMessage(err), "error"); }
    finally { setBusy(false); }
  };

  const openDetail = async (id: number) => {
    setDetailId(id);
    setDetail(null);
    setDetailLoading(true);
    try { setDetail(await baiDangApi.adminChiTiet(id)); }
    catch (err) { toast(getErrorMessage(err), "error"); setDetailId(null); }
    finally { setDetailLoading(false); }
  };

  if (loading && !data) return <AdminPageSkeleton variant="table" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;

  return <section className="admin-posts-page">
    <header className="admin-posts-heading">
      <div><span className="admin-posts-eyebrow">QUẢN TRỊ NỘI DUNG</span><h1>Quản lý bài đăng</h1><p>Theo dõi, kiểm duyệt và cập nhật trạng thái bài đăng trên hệ thống.</p></div>
      <div className="admin-posts-heading-actions"><button type="button" className="admin-posts-export" onClick={() => window.print()}><Icon name="image" size={17}/> Xuất danh sách</button><AdminRefreshButton/></div>
    </header>

    <section className="admin-posts-stats" aria-label="Thống kê bài đăng">
      <article className="admin-post-stat stat-total"><span>Tổng bài đăng</span><i><Icon name="image" size={19}/></i><strong>{counts.total.toLocaleString("vi-VN")}</strong><small>Trong hệ thống</small></article>
      <article className="admin-post-stat stat-pending"><span>Chờ duyệt</span><i><Icon name="edit" size={19}/></i><strong>{counts.pending.toLocaleString("vi-VN")}</strong><small>Cần xử lý</small></article>
      <article className="admin-post-stat stat-approved"><span>Đã duyệt</span><i><Icon name="check" size={19}/></i><strong>{counts.approved.toLocaleString("vi-VN")}</strong><small>Đang hiển thị</small></article>
      <article className="admin-post-stat stat-rejected"><span>Bị từ chối / ẩn</span><i><Icon name="flag" size={19}/></i><strong>{(counts.rejected + counts.hidden).toLocaleString("vi-VN")}</strong><small>Cần kiểm tra</small></article>
    </section>

    {metaError && <p className="admin-post-inline-error">Không tải được danh mục hoặc khu vực: {metaError}</p>}
    <section className="admin-posts-panel">
      <nav className="admin-post-tabs" aria-label="Lọc theo trạng thái">{filters.map((item) => {
        const count = item.value === "TatCa" ? counts.total : item.value === "ChoDuyet" ? counts.pending
          : item.value === "DaDuyet" ? counts.approved : item.value === "TuChoi" ? counts.rejected : counts.hidden;
        return <button type="button" key={item.value} className={filter === item.value ? "is-active" : ""} onClick={() => { setFilter(item.value); setPage(1); }}>{item.label}<small>{count.toLocaleString("vi-VN")}</small></button>;
      })}</nav>
      <div className="admin-posts-bulk">
        <label><input type="checkbox" aria-label="Chọn tất cả bài trên trang" checked={selectedAll} onChange={(event) => selectPage(event.target.checked)}/> Đã chọn: {selectedIds.length} tin</label>
        <button type="button" disabled={busy || !selectedIds.length} onClick={() => void bulkUpdate("DaDuyet")}><Icon name="check" size={15}/> Duyệt bài đã chọn</button>
        <button type="button" className="bulk-reject" disabled={busy || !selectedIds.length} onClick={() => void bulkUpdate("TuChoi")}><Icon name="x" size={15}/> Từ chối đã chọn</button>
      </div>
      <div className="admin-post-filters">
        <label className="admin-post-search"><Icon name="search" size={17}/><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tiêu đề, mã tin hoặc người đăng…" /></label>
        <div className="admin-post-select admin-post-category-select" ref={categoryMenuRef}><button type="button" className="admin-post-category-trigger" aria-haspopup="tree" aria-expanded={categoryOpen} onClick={() => setCategoryOpen((open) => !open)}><span>{selectedCategoryName ?? "Tất cả danh mục"}</span><Icon name="down" size={15}/></button>{categoryOpen && <div className="admin-post-category-menu" role="tree" aria-label="Chọn danh mục bài đăng"><button type="button" className={`admin-post-category-option admin-post-category-all${!categoryId ? " is-selected" : ""}`} role="treeitem" aria-selected={!categoryId} onClick={() => { setCategoryId(""); setPage(1); setCategoryOpen(false); }}><span className="admin-post-category-branch"><Icon name="grid" size={15}/></span><span>Tất cả danh mục</span>{!categoryId && <Icon name="check" size={15}/>}</button>{renderCategoryTree(meta?.categories ?? [])}</div>}</div>
        <label className="admin-post-select"><select value={cityId} onChange={(event) => { setCityId(event.target.value); setPage(1); }}><option value="">Khu vực: Toàn quốc</option>{meta?.cities.map((city: ThanhPho) => <option key={city.id} value={city.id}>{city.tenThanhPho}</option>)}</select></label>
        <label className="admin-post-select"><select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}><option value="moiNhat">Mới nhất</option><option value="cuNhat">Cũ nhất</option></select></label>
        <button type="button" className="admin-post-refresh" aria-label="Đặt lại bộ lọc" onClick={() => { setSearchInput(""); setKeyword(""); setCategoryId(""); setCityId(""); setFilter("TatCa"); setSort("moiNhat"); setPage(1); }}><Icon name="image" size={16}/></button>
      </div>
      {error && <p className="admin-post-inline-error">{error}</p>}
      <div className="admin-post-table-wrap" aria-busy={loading || busy || filterLoading}>
        <table className={"admin-post-table" + (loading || busy || filterLoading ? " is-loading" : "")}><thead><tr><th><input type="checkbox" aria-label="Chọn tất cả bài trên trang" checked={selectedAll} onChange={(event) => selectPage(event.target.checked)}/></th><th>MÃ TIN &amp; ẢNH</th><th>TIÊU ĐỀ &amp; DANH MỤC</th><th>NGƯỜI ĐĂNG</th><th>GIÁ NIÊM YẾT</th><th>THỜI GIAN TẠO</th><th>TRẠNG THÁI</th><th>HÀNH ĐỘNG</th></tr></thead>
          <tbody>{loading || busy || filterLoading ? Array.from({ length: Math.min(pageSize, 8) }, (_, index) => <tr className="admin-post-skeleton-row" key={"skeleton-" + index} aria-hidden="true">{Array.from({ length: 8 }, (_, cell) => <td key={cell}><i/></td>)}</tr>) : rows.length ? rows.map((post) => <tr key={post.id}>
            <td><input type="checkbox" aria-label={"Chọn tin " + post.maTin} checked={selectedIds.includes(post.id)} onChange={(event) => toggleSelected(post.id, event.target.checked)}/></td>
            <td><div className="admin-post-product">{post.anhDaiDien ? <img src={post.anhDaiDien} alt=""/> : <span className="admin-post-no-image"><Icon name="image" size={17}/></span>}<span>{post.maTin || "#" + post.id}</span></div></td>
            <td><strong className="admin-post-title">{post.tieuDe}</strong><small className="admin-post-category">{post.tenDanhMuc}</small></td>
            <td><strong>{post.tenNguoiDang}</strong><small>{post.soDienThoaiLienHe}</small></td><td><strong className="admin-post-price">{money(post.giaTien)}</strong></td><td>{dateLabel(post.ngayDang)}</td>
            <td><span className={"admin-post-status status-" + statusClasses[post.trangThai]}><i/>{statusLabels[post.trangThai]}</span></td>
            <td><div className="admin-post-actions"><button type="button" title="Xem chi tiết" aria-label={"Xem chi tiết tin " + post.maTin} onClick={() => void openDetail(post.id)}><Icon name="search" size={16}/></button><button type="button" title="Sửa trạng thái" aria-label={"Sửa trạng thái tin " + post.maTin} onClick={() => setEditing(post)}><Icon name="edit" size={16}/></button></div></td>
          </tr>) : <tr><td colSpan={8} className="admin-post-empty">Không tìm thấy bài đăng phù hợp.</td></tr>}</tbody>
        </table>
      </div>
      <footer className="admin-post-footer"><span>Hiển thị <b>{rows.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, data?.totalCount ?? 0)}</b> trên tổng số <b>{(data?.totalCount ?? 0).toLocaleString("vi-VN")}</b> bài đăng</span>
        <label>Xem <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={10}>10 dòng</option><option value={20}>20 dòng</option><option value={50}>50 dòng</option></select></label>
        <nav aria-label="Phân trang"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>‹</button><button type="button" className="is-current">{page} / {totalPages}</button><button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)}>›</button></nav>
      </footer>
    </section>

    {detailId !== null && <div className="admin-post-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailId(null); }}><section className="admin-post-modal" role="dialog" aria-modal="true" aria-labelledby="admin-post-detail-title"><header><div><span>CHI TIẾT BÀI ĐĂNG · {detail?.maTin ?? "#" + detailId}</span><h2 id="admin-post-detail-title">{detail?.tieuDe ?? (detailLoading ? "Đang tải chi tiết…" : "Chi tiết bài đăng")}</h2></div><button type="button" onClick={() => setDetailId(null)} aria-label="Đóng"><Icon name="x"/></button></header>{detail && <><div className="admin-post-detail">{detail.anhDaiDien ? <img src={detail.anhDaiDien} alt={detail.tieuDe}/> : <div className="admin-post-no-image"><Icon name="image" size={24}/></div>}<div><span className={"admin-post-status status-" + statusClasses[detail.trangThai]}><i/>{statusLabels[detail.trangThai]}</span><h3>{money(detail.giaTien)}</h3><p>{detail.noiDung}</p><dl><div><dt>Người đăng</dt><dd>{detail.tenNguoiDang}</dd></div><div><dt>Điện thoại liên hệ</dt><dd>{detail.soDienThoaiLienHe}</dd></div><div><dt>Danh mục</dt><dd>{detail.tenDanhMuc}</dd></div><div><dt>Khu vực</dt><dd>{detail.diaChi}</dd></div><div><dt>Ngày tạo</dt><dd>{dateLabel(detail.ngayDang)}</dd></div></dl></div></div><footer><button type="button" className="detail-secondary" onClick={() => { setEditing(detail); setDetailId(null); }}><Icon name="edit" size={16}/> Sửa trạng thái</button><button type="button" className="detail-primary" onClick={() => setDetailId(null)}>Đóng chi tiết</button></footer></>}</section></div>}
    {editing && <div className="admin-post-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setEditing(null); }}><section className="admin-post-status-modal" role="dialog" aria-modal="true" aria-labelledby="admin-post-status-title"><header><div><span>CẬP NHẬT NỘI DUNG</span><h2 id="admin-post-status-title">Sửa trạng thái bài đăng</h2></div><button type="button" onClick={() => setEditing(null)} aria-label="Đóng"><Icon name="x"/></button></header><p><strong>{editing.maTin || "#" + editing.id}</strong> · {editing.tieuDe}</p><label>Trạng thái mới<select value={editing.trangThai} onChange={(event) => setEditing({ ...editing, trangThai: event.target.value as TrangThaiBaiDang })}>{statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><footer><button type="button" className="detail-secondary" onClick={() => setEditing(null)} disabled={busy}>Hủy</button><button type="button" className="detail-primary" onClick={() => void saveStatus()} disabled={busy}>{busy ? "Đang lưu…" : "Lưu trạng thái"}</button></footer></section></div>}
    {metaLoading && <span className="admin-post-meta-loading" role="status">Đang tải bộ lọc…</span>}
  </section>;
}
