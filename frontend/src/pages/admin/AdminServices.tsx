import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import Icon from "../../components/common/Icon";
import MaterialIcon from "../../components/common/MaterialIcon";
import { dichVuApi, type RevenueComparison, type AverageOrderComparison, type ServiceBuyerStats, type ServiceRevenueTable } from "../../api/dichVu";
import type { DichVu } from "../../types";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

const money = (amount: number) => `${amount.toLocaleString("vi-VN")} đ`;
interface AdminOutletContext { refreshContent: () => void }
type PlanDraft = Omit<Pick<DichVu, "tenDichVu" | "gia" | "thoiGianDichVu" | "luotDay" | "luotDang">,
  "gia" | "thoiGianDichVu" | "luotDay" | "luotDang"> & {
    gia: number | "";
    thoiGianDichVu: number | "";
    luotDay: number | "";
    luotDang: number | "";
  };
const emptyDraft: PlanDraft = { tenDichVu: "", gia: "", thoiGianDichVu: "", luotDay: "", luotDang: "" };

export default function AdminServices() {
  const { refreshContent } = useOutletContext<AdminOutletContext>();
  useDocumentTitle("Quản lý gói dịch vụ");
  const [plans, setPlans] = useState<DichVu[]>([]);
  const [stats, setStats] = useState<{ totalPurchases: number; mostPopularService: string; purchasesByService: Record<number, number> }>({ totalPurchases: 0, mostPopularService: "Chưa có dữ liệu", purchasesByService: {} });
  const [selectedRevenueMonth, setSelectedRevenueMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [selectedRevenueService, setSelectedRevenueService] = useState("");
  const [annualRevenue, setAnnualRevenue] = useState<RevenueComparison | null>(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState<RevenueComparison | null>(null);
  const [averageOrder, setAverageOrder] = useState<AverageOrderComparison | null>(null);
  const [serviceBuyers, setServiceBuyers] = useState<ServiceBuyerStats | null>(null);
  const [revenueTable, setRevenueTable] = useState<ServiceRevenueTable | null>(null);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [selected, setSelected] = useState<number[]>([]);
  const [planDialog, setPlanDialog] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<PlanDraft>(emptyDraft);
  const dialogBodyRef = useRef<HTMLDivElement>(null);
  // Tải danh sách gói và số liệu thống kê trực tiếp từ các endpoint quản trị.
  const loadPlans = async (): Promise<boolean> => {
    try {
      const [items, totalPurchases, popularService] = await Promise.all([dichVuApi.danhSachQuanTri(), dichVuApi.tongLuotMuaQuanTri(), dichVuApi.goiUaChuongQuanTri()]);
      setPlans(items);
      setStats({ totalPurchases, ...popularService });
      setLoadError("");
      return true;
    } catch {
      setLoadError("Không thể tải dữ liệu gói dịch vụ. Vui lòng thử tải lại.");
      return false;
    }
  };
  // Nạp lại riêng các số liệu doanh thu, dùng chung khi đổi bộ lọc và khi bấm làm mới.
  const loadRevenue = async () => {
    const selectedYear = Number(selectedRevenueMonth.slice(0, 4));
    const [yearData, monthData, averageData, userData, tableData] = await Promise.all([
      dichVuApi.doanhThuNamQuanTri(selectedYear),
      dichVuApi.doanhThuThangQuanTri(selectedRevenueMonth),
      dichVuApi.giaTriDonTrungBinhQuanTri(selectedRevenueMonth),
      dichVuApi.nguoiDungDangKyGoiQuanTri(),
      dichVuApi.bangDoanhThuQuanTri(selectedYear, selectedRevenueService ? Number(selectedRevenueService) : undefined),
    ]);
    setAnnualRevenue(yearData);
    setMonthlyRevenue(monthData);
    setAverageOrder(averageData);
    setServiceBuyers(userData);
    setRevenueTable(tableData);
  };
  useEffect(() => { void loadPlans(); }, []);
  // Tải KPI và bảng doanh thu khi người quản trị đổi tháng hoặc gói đang lọc.
  useEffect(() => {
    void loadRevenue().catch(() => setLoadError("Không thể tải thống kê doanh thu gói. Vui lòng thử tải lại."));
  }, [selectedRevenueMonth, selectedRevenueService]);
  useEffect(() => {
    if (!planDialog) return;
    // Mỗi lần mở form, đưa vùng cuộn của modal về đầu để các trường đầu tiên luôn hiển thị.
    if (dialogBodyRef.current) dialogBodyRef.current.scrollTop = 0;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [planDialog]);
  const filteredPlans = useMemo(() => plans.filter((plan) => {
    // Tìm kiếm, lọc và phân trang được xử lý ngay trên danh sách DB ở FE theo yêu cầu.
    const matches = plan.tenDichVu.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"));
    return matches && (filter === "all" || (filter === "active" ? plan.trangThai === "HoatDong" : plan.trangThai !== "HoatDong"));
  }), [plans, search, filter]);
  // Lọc và phân trang dữ liệu đã tải ở FE; BE chỉ cung cấp toàn bộ danh sách.
  const visiblePlans = filteredPlans.slice((page - 1) * pageSize, page * pageSize);
  const totalRevenue = revenueTable?.tongDoanhThu ?? 0;
  const totalPurchases = revenueTable?.tongLuotMua ?? 0;
  const percentageLabel = (value: number | undefined) => `${(value ?? 0) > 0 ? "+" : ""}${(value ?? 0).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;
  const toggleSelected = (id: number) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const openCreate = () => { setEditingId(null); setDraft({ ...emptyDraft }); setPlanDialog(true); };
  const openEdit = (plan: DichVu) => { setEditingId(plan.id); setDraft({ tenDichVu: plan.tenDichVu, gia: plan.gia, thoiGianDichVu: plan.thoiGianDichVu, luotDay: plan.luotDay, luotDang: plan.luotDang }); setPlanDialog(true); };
  // Lưu gói vào DB qua POST/PUT rồi tải lại danh sách để giao diện khớp dữ liệu thật.
  const savePlan = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const request = {
        tenDichVu: draft.tenDichVu.trim(),
        gia: Number(draft.gia),
        thoiGianDichVu: Number(draft.thoiGianDichVu),
        luotDay: Number(draft.luotDay),
        luotDang: Number(draft.luotDang),
      };
      if (editingId !== null) await dichVuApi.capNhat(editingId, request);
      else await dichVuApi.tao(request);
      await loadPlans();
      setPlanDialog(false);
    } catch {
      setLoadError("Không thể lưu gói dịch vụ. Vui lòng kiểm tra thông tin và thử lại.");
    }
  };
  const cancelPlan = () => {
    setDraft({ ...emptyDraft });
    setEditingId(null);
    setPlanDialog(false);
  };

  const PlanCard = ({ plan }: { plan: DichVu }) => <article className="admin-plan-card plan-orange" key={plan.id}>
    <header><span>Gói dịch vụ</span><b>{plan.trangThai === "HoatDong" ? "Đang hiển thị" : "Tạm ẩn"}</b></header>
    <h3>{plan.tenDichVu}</h3><p>{plan.luotDang} lượt đăng · {plan.luotDay} lượt đẩy tin</p>
    <strong>{money(plan.gia)}<small> / gói</small></strong>
    <ul><li>{plan.thoiGianDichVu} ngày sử dụng</li><li>{plan.luotDay} lượt đẩy tin</li><li>{plan.luotDang} lượt đăng</li></ul>
    <button onClick={() => openEdit(plan)}>Chỉnh sửa gói</button>
  </article>;

  return <div className="admin-services-page">
    <header className="admin-services-heading"><div><div className="admin-version"><span>QUẢN LÝ KINH DOANH DỊCH VỤ</span><i /> Doanh thu &amp; gói dịch vụ</div><h1>Quản lý gói dịch vụ</h1><p>Quản lý danh sách gói, giá bán, lượt sử dụng và theo dõi doanh thu dịch vụ trên hệ thống.</p></div><div className="admin-services-actions"><button className="admin-service-export" onClick={() => window.alert("Chức năng xuất báo cáo sẽ được bổ sung sau.")}>↓ Xuất báo cáo</button><button className="admin-service-add" onClick={openCreate}>＋ Tạo gói dịch vụ</button><button type="button" className="admin-content-refresh" onClick={refreshContent} aria-label="Làm mới dữ liệu gói dịch vụ" title="Làm mới dữ liệu"><MaterialIcon name="refresh" size={17} /><span>Làm mới dữ liệu</span></button></div></header>

    <section className="admin-service-section"><div className="admin-service-section-title"><div><span>01</span><div><h2>Quản lý gói dịch vụ</h2><p>Tổng quan danh mục và tình trạng các gói hiện hành</p></div></div></div>
      <div className="admin-service-kpis plan-kpis">
        <article className="service-kpi service-kpi-orange"><div><span>TỔNG SỐ GÓI DỊCH VỤ</span><i>▤</i></div><strong>{plans.length.toString().padStart(2, "0")}</strong><footer><b>↗ Danh mục dịch vụ</b><span>Tất cả gói hiện có</span></footer></article>
        <article className="service-kpi service-kpi-green"><div><span>GÓI ĐANG HOẠT ĐỘNG</span><i>✓</i></div><strong>{plans.filter((plan) => plan.trangThai === "HoatDong").length.toString().padStart(2, "0")}</strong><footer><b>● Đang hiển thị</b><span>cho khách hàng</span></footer></article>
        <article className="service-kpi service-kpi-blue"><div><span>LƯỢT MUA GÓI</span><i>♧</i></div><strong>{stats.totalPurchases.toLocaleString("vi-VN")}</strong><footer><b>Thanh toán thành công</b><span>tổng lượt mua</span></footer></article>
        <article className="service-kpi service-kpi-violet"><div><span>GÓI ĐƯỢC ƯA CHUỘNG</span><i>♛</i></div><strong className="service-kpi-name">{stats.mostPopularService}</strong><footer><b>{stats.purchasesByService[plans.find((plan) => plan.tenDichVu === stats.mostPopularService)?.id ?? -1] ?? 0} lượt mua</b><span>phổ biến nhất</span></footer></article>
      </div>
      {loadError && <p role="alert">{loadError}</p>}
      <div className="admin-service-toolbar"><label><Icon name="search" size={17} /><input placeholder="Tìm tên gói dịch vụ..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}><option value="all">Tất cả trạng thái</option><option value="active">Đang hoạt động</option><option value="inactive">Đang tạm ẩn</option></select><span>{filteredPlans.length} gói dịch vụ</span></div>
      <div className="admin-service-table-wrap"><table className="admin-service-table"><thead><tr><th><input type="checkbox" aria-label="Chọn tất cả gói" checked={visiblePlans.length > 0 && visiblePlans.every((plan) => selected.includes(plan.id))} onChange={() => setSelected((current) => visiblePlans.every((plan) => current.includes(plan.id)) ? current.filter((id) => !visiblePlans.some((plan) => plan.id === id)) : [...new Set([...current, ...visiblePlans.map((plan) => plan.id)])])} /></th><th>TÊN GÓI DỊCH VỤ</th><th>QUYỀN LỢI</th><th>CHU KỲ</th><th>LƯỢT MUA</th><th>GIÁ BÁN</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>{visiblePlans.map((plan) => <tr key={plan.id}><td><input type="checkbox" aria-label={`Chọn ${plan.tenDichVu}`} checked={selected.includes(plan.id)} onChange={() => toggleSelected(plan.id)} /></td><td><div className="service-plan-name"><i className="plan-icon plan-icon-orange"><Icon name="tag" size={16} /></i><span><strong>{plan.tenDichVu}</strong><small>Mã gói #{plan.id}</small></span></div></td><td><span className="service-benefit">＋{plan.luotDay} lượt đẩy tin</span><small className="service-desc">{plan.luotDang} lượt đăng</small></td><td><strong>{plan.thoiGianDichVu} ngày</strong><small>mỗi chu kỳ</small></td><td><strong>{(stats.purchasesByService[plan.id] ?? 0).toLocaleString("vi-VN")}</strong><small>lượt mua thành công</small></td><td><strong className="service-price">{money(plan.gia)}</strong><small>đã gồm thuế</small></td><td><span className={`service-state ${plan.trangThai === "HoatDong" ? "is-active" : "is-paused"}`}><i />{plan.trangThai === "HoatDong" ? "Đang hoạt động" : "Đang tạm ẩn"}</span></td><td><button className="service-edit-button" onClick={() => openEdit(plan)}><Icon name="edit" size={15} /> Chỉnh sửa</button><button className={`service-edit-button ${plan.trangThai === "HoatDong" ? "is-deactivate" : "is-activate"}`} onClick={async () => { try { await dichVuApi.doiTrangThai(plan.id); await loadPlans(); } catch { setLoadError("Không thể cập nhật trạng thái gói dịch vụ."); } }}>{plan.trangThai === "HoatDong" ? "Tạm ẩn" : "Kích hoạt"}</button></td></tr>)}</tbody></table></div>
      <div className="admin-service-table-footer"><span>Hiển thị <b>{visiblePlans.length}</b> trên <b>{filteredPlans.length}</b> gói dịch vụ{selected.length > 0 && ` · Đã chọn ${selected.length}`}</span><div><button disabled={page === 1} onClick={() => setPage(page - 1)}>‹</button><span> Trang {page} / {Math.max(1, Math.ceil(filteredPlans.length / pageSize))} </span><button disabled={page * pageSize >= filteredPlans.length} onClick={() => setPage(page + 1)}>›</button></div></div>
    </section>

    <section className="admin-service-section revenue-section"><div className="admin-service-section-title"><div><span>02</span><div><h2>Doanh thu gói</h2><p>Thống kê doanh thu và hiệu quả kinh doanh dịch vụ</p></div></div><div className="admin-service-revenue-filters"><input aria-label="Chọn tháng thống kê" type="month" value={selectedRevenueMonth} onChange={(event) => setSelectedRevenueMonth(event.target.value)} /><select aria-label="Lọc doanh thu theo gói" value={selectedRevenueService} onChange={(event) => setSelectedRevenueService(event.target.value)}><option value="">Tất cả các gói dịch vụ</option>{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.tenDichVu}</option>)}</select></div></div>
      <div className="admin-service-kpis revenue-kpis">
        <article className="service-kpi service-kpi-orange"><div><span>TỔNG DOANH THU GÓI</span><i>₫</i></div><strong>{money(annualRevenue?.doanhThu ?? 0)}</strong><footer><b>{percentageLabel(annualRevenue?.thayDoiPhanTram)}</b><span>so với năm trước</span></footer></article>
        <article className="service-kpi service-kpi-blue"><div><span>DOANH THU THÁNG</span><i>▥</i></div><strong>{money(monthlyRevenue?.doanhThu ?? 0)}</strong><footer><b>{percentageLabel(monthlyRevenue?.thayDoiPhanTram)}</b><span>so với cùng tháng năm trước</span></footer></article>
        <article className="service-kpi service-kpi-violet"><div><span>GIÁ TRỊ ĐƠN TRUNG BÌNH</span><i>◉</i></div><strong>{money(averageOrder?.giaTriTrungBinh ?? 0)}</strong><footer><b>{percentageLabel(averageOrder?.thayDoiPhanTram)}</b><span>so với cùng tháng năm trước</span></footer></article>
        <article className="service-kpi service-kpi-green"><div><span>NGƯỜI DÙNG ĐĂNG KÍ GÓI</span><i>♧</i></div><strong>{(serviceBuyers?.soNguoiMua ?? 0).toLocaleString("vi-VN")}</strong><footer><b>{percentageLabel(serviceBuyers?.tyLePhanTram)}</b><span>trên {serviceBuyers?.tongNguoiDung.toLocaleString("vi-VN") ?? "0"} người dùng</span></footer></article>
      </div>
      <div className="admin-revenue-table-wrap"><table className="admin-revenue-table"><thead><tr><th>THÁNG / KỲ ĐỐI SOÁT</th><th>DOANH THU THỰC TẾ</th><th>LƯỢT MUA</th><th>GÓI ĐƯỢC ƯA CHUỘNG</th><th>TĂNG TRƯỞNG</th><th>TỶ TRỌNG</th></tr></thead><tbody>{revenueTable?.cacThang.map((item) => <tr key={`${item.nam}-${item.thang}`}><td><strong>● {String(item.thang).padStart(2, "0")}/{item.nam}</strong></td><td className="service-price">{money(item.doanhThu)}</td><td>{item.luotMua.toLocaleString("vi-VN")} lượt</td><td><span className="service-best-plan">✦ {item.goiBanChay}</span></td><td className={item.tangTruongPhanTram < 0 ? "growth-down" : "growth-up"}>{percentageLabel(item.tangTruongPhanTram)}</td><td><div className="service-share"><i style={{ width: `${Math.min(100, item.tyTrongPhanTram)}%` }} /><span>{item.tyTrongPhanTram.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</span></div></td></tr>)}</tbody><tfoot><tr><th>TỔNG DOANH THU GHI NHẬN</th><th>{money(totalRevenue)}</th><th>{totalPurchases.toLocaleString("vi-VN")} lượt</th><th>Toàn bộ gói dịch vụ</th><th>—</th><th>100%</th></tr></tfoot></table></div>
    </section>

    <section className="admin-service-section admin-plan-preview"><div className="admin-service-section-title"><div><span>03</span><div><h2>Xem trước gói dịch vụ</h2><p>Các gói đang được hiển thị cho khách hàng trên website</p></div></div><a href="/dich-vu" target="_blank" rel="noreferrer">Mở trang dịch vụ ↗</a></div><div className="admin-plan-grid">{plans.slice(0, 4).map((plan) => <PlanCard key={plan.id} plan={plan} />)}</div></section>
    <p className="admin-service-caption">Danh sách gói và thống kê lượt mua được tải từ cơ sở dữ liệu.</p>
    {planDialog && createPortal(<div className="admin-plan-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) cancelPlan(); }}><form className="admin-plan-dialog" onSubmit={savePlan}><header className="admin-plan-dialog-header"><div><div className="admin-version"><span>GÓI DỊCH VỤ</span><i /> {editingId === null ? "Tạo mới" : "Chỉnh sửa"}</div><h2>{editingId === null ? "Thêm mới gói dịch vụ" : "Chỉnh sửa gói dịch vụ"}</h2><p>Thiết lập thông tin, quyền lợi và giá bán cho gói dịch vụ.</p></div><button type="button" aria-label="Đóng" onClick={cancelPlan}>×</button></header><div ref={dialogBodyRef} className="admin-plan-dialog-body"><div className="admin-plan-form-column">
      <section className="plan-form-section"><header><span>1</span><div><h3>Thông tin gói dịch vụ</h3><p>Nhập thông tin gói, các trường tạo mới đang để trống.</p></div><b>BẮT BUỘC</b></header>
        <label className="plan-form-field">Tên gói dịch vụ <em>*</em><input required maxLength={255} placeholder="Ví dụ: Gói Tiêu Chuẩn" value={draft.tenDichVu} onChange={(event) => setDraft({ ...draft, tenDichVu: event.target.value })} /></label>
        <label className="plan-form-field">Giá bán (VND) <em>*</em><input className="plan-price-input" type="number" required min="0" step="1" placeholder="Nhập giá bán" value={draft.gia} onChange={(event) => setDraft({ ...draft, gia: event.target.value === "" ? "" : Number(event.target.value) })} /></label>
        <label className="plan-form-field">Thời hạn <em>*</em><select required value={draft.thoiGianDichVu} onChange={(event) => setDraft({ ...draft, thoiGianDichVu: event.target.value === "" ? "" : Number(event.target.value) })}><option value="">Chọn thời hạn</option><option value="7">7 ngày</option><option value="30">30 ngày</option><option value="90">90 ngày</option><option value="365">1 năm (365 ngày)</option></select></label>
        <label className="plan-form-field">Lượt đẩy tin <em>*</em><input type="number" required min="0" step="1" placeholder="Nhập số lượt đẩy tin" value={draft.luotDay} onChange={(event) => setDraft({ ...draft, luotDay: event.target.value === "" ? "" : Number(event.target.value) })} /></label>
        <label className="plan-form-field">Lượt đăng <em>*</em><input type="number" required min="0" step="1" placeholder="Nhập số lượt đăng" value={draft.luotDang} onChange={(event) => setDraft({ ...draft, luotDang: event.target.value === "" ? "" : Number(event.target.value) })} /></label>
      </section>
      <div className="plan-form-submit-actions"><button type="submit">＋ {editingId === null ? "Tạo gói dịch vụ" : "Lưu thay đổi"}</button></div>
      </div><aside className="admin-plan-preview-column"><div className="admin-plan-live-preview"><header><strong>◉ Xem trước gói dịch vụ</strong><span>Web Card</span></header><article className="admin-plan-card plan-orange"><header><span>Gói dịch vụ</span><b>ĐANG HIỂN THỊ</b></header><h3>{draft.tenDichVu || "Tên gói dịch vụ"}</h3><p>{draft.luotDang || 0} lượt đăng · {draft.luotDay || 0} lượt đẩy tin</p><strong>{money(Number(draft.gia || 0))}<small> / {draft.thoiGianDichVu || "…"} ngày</small></strong><ul><li>{draft.luotDay || 0} lượt đẩy tin</li><li>{draft.luotDang || 0} lượt đăng</li></ul></article></div></aside></div><footer className="admin-plan-dialog-footer"><span>ⓘ Thông tin gói dịch vụ sẽ được đồng bộ ngay khi lưu.</span><div><button type="button" onClick={cancelPlan}>Đóng</button></div></footer></form></div>, document.body)}
  </div>;
}
