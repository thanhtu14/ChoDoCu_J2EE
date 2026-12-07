import { useEffect, useMemo, useState } from "react";
import Icon from "../../components/common/Icon";
import AdminRefreshButton from "../../components/admin/AdminRefreshButton";
import { thanhToanAdminApi, type AdminPaymentRecord } from "../../api/thanhToanAdmin";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

type TransactionStatus = "ThanhCong" | "ChoXacNhan" | "ThatBai";
interface AdminTransaction {
  id: string;
  orderCode: string;
  service: string;
  product: string;
  customer: string;
  customerId: number;
  initials: string;
  amount: number;
  gateway: string;
  paymentMethod: string;
  createdAt: string;
  paidAt: string | null;
  status: TransactionStatus;
  phone: string | null;
  email: string | null;
  gatewayTransactionCode: string | null;
  providerResponseCode: string | null;
  purchaseStatus: string;
}

const statusLabels: Record<TransactionStatus, string> = {
  ThanhCong: "Thành công",
  ChoXacNhan: "Chờ xử lý",
  ThatBai: "Thất bại",
};

const formatTransactionMoney = (amount: number) => `${amount.toLocaleString("vi-VN")} đ`;
const dateLabel = (value: string | null) => value
  ? new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value))
  : "Chưa ghi nhận";

function toAdminTransaction(payment: AdminPaymentRecord): AdminTransaction {
  const status: TransactionStatus = payment.trangThai === "ChoXuLy"
    ? "ChoXacNhan"
    : payment.trangThai;
  const customerName = payment.hoTenNguoiDung || "Chưa có tên";

  return {
    id: String(payment.idThanhToan),
    orderCode: payment.maGiaoDichNgoai || `DV-${payment.idMuaDichVu}`,
    service: payment.tenDichVu,
    product: "Mua gói dịch vụ",
    customer: customerName,
    customerId: payment.idNguoiDung,
    initials: customerName.trim().split(/\s+/).slice(-2).map((part) => part[0] ?? "").join("").toLocaleUpperCase("vi"),
    amount: payment.tongTien,
    gateway: payment.tenPhuongThuc,
    paymentMethod: payment.tenPhuongThuc,
    createdAt: payment.ngayTao,
    paidAt: payment.ngayThanhToan,
    status,
    phone: payment.soDienThoai,
    email: payment.email,
    gatewayTransactionCode: payment.maGiaoDichCongTT,
    providerResponseCode: payment.maPhanHoiCongTT,
    purchaseStatus: payment.trangThaiMuaDichVu,
  };
}

export default function AdminTransactions() {
  useDocumentTitle("Quản lý giao dịch & thanh toán");
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [successfulStats, setSuccessfulStats] = useState({ soGiaoDich: 0, tongDoanhThu: 0, thayDoiDoanhThuPhanTram: 0 });
  const [pendingStats, setPendingStats] = useState({ soGiaoDich: 0, tongTienDangCho: 0 });
  const [failureStats, setFailureStats] = useState({ soGiaoDichThatBai: 0, tongGiaoDich: 0, tyLeThatBaiPhanTram: 0, coDuLieuHoanTien: false });
  const [popularMethod, setPopularMethod] = useState({ tenCong: "Chưa có dữ liệu", soGiaoDich: 0, tongGiaoDich: 0, tyTrongPhanTram: 0 });
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [gateway, setGateway] = useState("all");
  const [range, setRange] = useState("7");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [detailTransaction, setDetailTransaction] = useState<AdminTransaction | null>(null);
  const pageSize = 8;

  // Tải KPI và toàn bộ danh sách một lần; mọi thao tác tìm kiếm/lọc/phân trang ở phía trình duyệt.
  useEffect(() => {
    Promise.all([
      thanhToanAdminApi.giaoDichThanhCong(),
      thanhToanAdminApi.giaoDichDangCho(),
      thanhToanAdminApi.giaoDichThatBaiHoanTien(),
      thanhToanAdminApi.congThanhToanPhoBien(),
      thanhToanAdminApi.danhSachQuanTri(),
    ]).then(([successful, pending, failures, popular, rows]) => {
      setSuccessfulStats(successful);
      setPendingStats(pending);
      setFailureStats(failures);
      setPopularMethod(popular);
      setTransactions(rows.map(toAdminTransaction));
      setLoadError("");
    }).catch(() => {
      setLoadError("Không thể tải dữ liệu giao dịch từ máy chủ. Vui lòng làm mới để thử lại.");
    });
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi");
    return transactions.filter((row) => {
      const searchableValues = [row.id, row.orderCode, row.customer, row.phone ?? "", row.email ?? "", row.service, row.gateway];
      const matchesSearch = !query || searchableValues.some((value) => value.toLocaleLowerCase("vi").includes(query));
      const withinRange = range === "all" || Date.now() - Date.parse(row.createdAt) <= Number(range) * 86400000;
      return matchesSearch && (status === "all" || row.status === status) && (gateway === "all" || row.gateway === gateway) && withinRange;
    });
  }, [transactions, search, status, gateway, range]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const availableGateways = [...new Set(transactions.map((row) => row.gateway))];

  const exportCsv = () => {
    const rows = [["Mã giao dịch", "Mã đơn", "Gói dịch vụ", "Khách hàng", "Số điện thoại", "Email", "Số tiền", "Phương thức thanh toán", "Thời gian tạo", "Trạng thái"], ...filtered.map((row) => [row.id, row.orderCode, row.service, row.customer, row.phone ?? "", row.email ?? "", String(row.amount), row.paymentMethod, dateLabel(row.createdAt), statusLabels[row.status]])];
    const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "giao-dich-thanh-toan.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const toggleOne = (id: string) => setSelected((current) => current.includes(id)
    ? current.filter((value) => value !== id)
    : [...current, id]);
  const togglePage = () => setSelected((current) => visible.every((row) => current.includes(row.id))
    ? current.filter((id) => !visible.some((row) => row.id === id))
    : [...new Set([...current, ...visible.map((row) => row.id)])]);

  return <div className="admin-transactions-page">
    <div className="admin-tx-heading"><div><div className="admin-version"><span>TÀI CHÍNH &amp; DOANH THU</span><i /> Theo dõi giao dịch</div><h1>Quản lý giao dịch &amp; Thanh toán</h1><p>Theo dõi lịch sử thanh toán và giao dịch mua dịch vụ trên nền tảng Chợ Đồ Cũ.</p></div><div className="admin-tx-actions"><button className="admin-tx-export" onClick={exportCsv}><Icon name="send" size={14} /> Xuất sao kê Excel</button><AdminRefreshButton/></div></div>
    {loadError && <p role="alert">{loadError}</p>}

    <section className="admin-tx-kpis">
      <article className="tx-kpi tx-kpi-green"><div><span>TỔNG THANH CÔNG</span><i><Icon name="check" size={15} /></i></div><strong>{successfulStats.soGiaoDich.toLocaleString("vi-VN")} <small>đơn</small></strong><footer><span>Tổng doanh thu</span><b>{formatTransactionMoney(successfulStats.tongDoanhThu)}</b><em>{successfulStats.thayDoiDoanhThuPhanTram > 0 ? "+" : ""}{successfulStats.thayDoiDoanhThuPhanTram.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% tháng này</em></footer></article>
      <article className="tx-kpi tx-kpi-gold"><div><span>CHỜ DUYỆT / CHỜ CK</span><i><Icon name="wallet" size={15} /></i></div><strong>{pendingStats.soGiaoDich.toLocaleString("vi-VN")} <small>đơn</small></strong><footer><span>Giá trị chờ</span><b>{formatTransactionMoney(pendingStats.tongTienDangCho)}</b><em>Cần xử lý</em></footer></article>
      <article className="tx-kpi tx-kpi-red"><div><span>GIAO DỊCH THẤT BẠI</span><i><Icon name="x" size={15} /></i></div><strong>{failureStats.soGiaoDichThatBai.toLocaleString("vi-VN")} <small>đơn</small></strong><footer><span>Tỷ lệ thất bại</span><b>{failureStats.tyLeThatBaiPhanTram.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%</b><em>{failureStats.coDuLieuHoanTien ? "Có dữ liệu hoàn tiền" : "Backend chưa hỗ trợ hoàn tiền"}</em></footer></article>
      <article className="tx-kpi tx-kpi-violet"><div><span>CỔNG PHỔ BIẾN NHẤT</span><i><Icon name="grid" size={15} /></i></div><strong>{popularMethod.tenCong}</strong><footer><span>Tỷ trọng giao dịch</span><b>{popularMethod.tyTrongPhanTram.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% tổng giao dịch</b><div className="tx-progress"><i style={{ width: `${Math.min(100, popularMethod.tyTrongPhanTram)}%` }} /></div></footer></article>
    </section>

    <section className="admin-tx-panel">
      <div className="admin-tx-filters"><label className="tx-search"><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Tìm theo mã GD, mã đơn, tên, SĐT, email..." /><Icon name="search" size={17} /></label><label className="tx-select"><select value={gateway} onChange={(event) => { setGateway(event.target.value); setPage(1); }}><option value="all">Cổng: Tất cả cổng</option>{availableGateways.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label className="tx-select"><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">Trạng thái: Tất cả</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label className="tx-select tx-range"><select value={range} onChange={(event) => { setRange(event.target.value); setPage(1); }}><option value="7">7 ngày qua</option><option value="30">30 ngày qua</option><option value="90">90 ngày qua</option><option value="all">Toàn thời gian</option></select><span>▦</span></label></div>
      <div className="admin-tx-table-wrap"><table className="admin-tx-table"><thead><tr><th><input aria-label="Chọn tất cả giao dịch trang này" type="checkbox" checked={visible.length > 0 && visible.every((row) => selected.includes(row.id))} onChange={togglePage} /></th><th>MÃ GIAO DỊCH</th><th>GÓI DỊCH VỤ</th><th>KHÁCH HÀNG</th><th>SỐ TIỀN</th><th>CỔNG / KÊNH TT</th><th>THỜI GIAN</th><th>TRẠNG THÁI</th><th>HÀNH ĐỘNG</th></tr></thead><tbody>{visible.map((row) => <tr key={row.id}><td><input aria-label={`Chọn giao dịch ${row.id}`} type="checkbox" checked={selected.includes(row.id)} onChange={() => toggleOne(row.id)} /></td><td><strong className="tx-id">#{row.id}</strong><small>{row.orderCode}</small></td><td><strong className="tx-package">{row.service}</strong><small>{row.product}</small></td><td><div className="tx-customer"><i>{row.initials}</i><span><strong>{row.customer}</strong><small>{row.phone || row.email || "Không có thông tin liên hệ"}</small></span></div></td><td><strong className="tx-amount">{formatTransactionMoney(row.amount)}</strong><small>Giá trị giao dịch</small></td><td><strong className="tx-gateway"><i>{row.gateway.toLocaleUpperCase("vi").startsWith("MOMO") ? "M" : row.gateway.toLocaleUpperCase("vi").startsWith("VNPAY") ? "V" : "₫"}</i>{row.gateway}</strong><small>{row.paymentMethod}</small></td><td><strong className="tx-time">{dateLabel(row.createdAt)}</strong><small>{row.paidAt ? `Thanh toán ${dateLabel(row.paidAt)}` : "Chưa thanh toán"}</small></td><td><span className={`tx-status tx-status-${row.status.toLowerCase()}`}><i />{statusLabels[row.status]}</span></td><td><button className="tx-detail" onClick={() => setDetailTransaction(row)}>Xem chi tiết <Icon name="right" size={12} /></button></td></tr>)}{visible.length === 0 && <tr><td colSpan={9} className="tx-empty">{loadError ? "Không tải được dữ liệu giao dịch." : "Không tìm thấy giao dịch phù hợp với bộ lọc."}</td></tr>}</tbody></table></div>
      <footer className="admin-tx-table-footer"><span>Hiển thị <b>{filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)}</b> trên <b>{filtered.length}</b> giao dịch{selected.length > 0 && <em> · Đã chọn {selected.length}</em>}</span><nav aria-label="Phân trang giao dịch"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>‹</button>{Array.from({ length: pages }, (_, index) => index + 1).map((value) => <button key={value} className={page === value ? "is-current" : ""} onClick={() => setPage(value)}>{value}</button>)}<button disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>›</button></nav></footer>
    </section>
    <p className="admin-tx-caption">Danh sách giao dịch và thống kê được tải từ cơ sở dữ liệu; tìm kiếm và lọc được xử lý trong trình duyệt.</p>

    {detailTransaction && <div className="tx-detail-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailTransaction(null); }}><section className="tx-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="tx-detail-title"><header className="tx-detail-header"><div><span className="admin-version"><span>GIAO DỊCH &amp; THANH TOÁN</span><i /> Chi tiết giao dịch</span><h2 id="tx-detail-title">Chi tiết giao dịch #{detailTransaction.id}</h2></div><button onClick={() => setDetailTransaction(null)} aria-label="Đóng chi tiết">×</button></header>
      <div className="tx-detail-summary"><div className="tx-detail-status-icon"><Icon name={detailTransaction.status === "ThanhCong" ? "check" : "wallet"} size={20} /></div><div><strong>Mã đơn: {detailTransaction.orderCode}</strong><span className={`tx-status tx-status-${detailTransaction.status.toLowerCase()}`}><i />{statusLabels[detailTransaction.status]}</span><small>Tạo lúc {dateLabel(detailTransaction.createdAt)} · Thanh toán {dateLabel(detailTransaction.paidAt)}</small></div><div><small>CỔNG THANH TOÁN</small><b>{detailTransaction.gateway}</b><small>MÃ GIAO DỊCH CỔNG</small><b>{detailTransaction.gatewayTransactionCode || "Chưa có"}</b></div></div>
      <div className="tx-detail-grid"><article className="tx-detail-card"><h3><Icon name="wallet" size={16} /> Thông tin giao dịch</h3><div className="tx-detail-service"><i>✦</i><div><strong>{detailTransaction.service}</strong><span>{detailTransaction.product}</span><b>{formatTransactionMoney(detailTransaction.amount)}</b></div></div><dl><div><dt>Mã giao dịch nội bộ</dt><dd>{detailTransaction.orderCode}</dd></div><div><dt>Phản hồi từ cổng</dt><dd>{detailTransaction.providerResponseCode || "Chưa có"}</dd></div><div><dt>Phương thức thanh toán</dt><dd>{detailTransaction.paymentMethod}</dd></div><div className="tx-detail-total"><dt>TRẠNG THÁI GÓI</dt><dd>{detailTransaction.purchaseStatus}</dd></div></dl></article>
      <article className="tx-detail-card"><h3><Icon name="user" size={16} /> Khách hàng thanh toán</h3><div className="tx-detail-customer"><i>{detailTransaction.initials}</i><div><strong>{detailTransaction.customer}</strong><span>Người dùng #{detailTransaction.customerId}</span></div></div><dl><div><dt>Số điện thoại</dt><dd>{detailTransaction.phone || "Chưa cập nhật"}</dd></div><div><dt>Email</dt><dd>{detailTransaction.email || "Chưa cập nhật"}</dd></div><div><dt>Mã giao dịch</dt><dd>#{detailTransaction.id}</dd></div><div><dt>Gói dịch vụ</dt><dd>{detailTransaction.service}</dd></div></dl></article></div>
      <div className="tx-detail-grid tx-detail-lower"><article className="tx-detail-card"><h3><Icon name="check" size={16} /> Nhật ký &amp; trạng thái giao dịch</h3><ol className="tx-detail-timeline"><li><i /><div><strong>Giao dịch được tạo</strong><small>{dateLabel(detailTransaction.createdAt)} · Hệ thống khởi tạo thanh toán.</small></div></li><li><i /><div><strong>{detailTransaction.paidAt ? "Thanh toán đã được ghi nhận" : statusLabels[detailTransaction.status]}</strong><small>{dateLabel(detailTransaction.paidAt)} · {detailTransaction.gateway}.</small></div></li><li><i /><div><strong>Trạng thái gói</strong><small>{detailTransaction.purchaseStatus} · {detailTransaction.service}.</small></div></li></ol></article><article className="tx-detail-card"><h3><Icon name="shield" size={16} /> Thông tin quản trị</h3><button className="tx-detail-action" onClick={() => window.print()}>In biên nhận thanh toán</button><button className="tx-detail-action" onClick={() => navigator.clipboard?.writeText(detailTransaction.id)}>Sao chép mã giao dịch</button><p>Dữ liệu chi tiết được tải từ giao dịch trong cơ sở dữ liệu.</p></article></div><footer className="tx-detail-footer"><span>Nhật ký hệ thống · {detailTransaction.id}</span><button onClick={() => setDetailTransaction(null)}>Quay lại danh sách</button></footer></section></div>}
  </div>;
}
