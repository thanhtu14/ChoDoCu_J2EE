import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { dichVuApi } from "../../api/dichVu";
import { Spinner } from "../../components/common/State";
import MaterialIcon from "../../components/common/MaterialIcon";
import type { MuaDichVuResponse } from "../../types";
import { formatPrice } from "../../utils/format";

export default function PaymentResultPage() {
  const [params] = useSearchParams();
  const paymentId = Number(params.get("paymentId"));
  const [payment, setPayment] = useState<MuaDichVuResponse | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      setError("Không tìm thấy mã hóa đơn trong đường dẫn quay về.");
      return;
    }
    try { setPayment(await dichVuApi.trangThai(paymentId)); setError(""); }
    catch { setError("Chưa thể tra cứu hóa đơn. Hãy đăng nhập lại rồi kiểm tra trạng thái trong trang dịch vụ."); }
  }, [paymentId]);

  useEffect(() => {
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      setError("Không tìm thấy mã hóa đơn trong đường dẫn quay về.");
      return;
    }
    dichVuApi.batDauTiepTuc(paymentId)
      .then(setPayment)
      .catch(() => setError("Chưa thể tra cứu hóa đơn. Hãy đăng nhập lại rồi kiểm tra trạng thái trong trang dịch vụ."));
  }, [paymentId]);
  useEffect(() => {
    if (payment?.trangThai !== "ChoXuLy") return;
    const timer = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(timer);
  }, [payment?.trangThai, refresh]);

  const success = payment?.trangThai === "ThanhCong";
  const failed = payment?.trangThai === "ThatBai";
  const pending = !error && (!payment || payment.trangThai === "ChoXuLy");
  const orderCode = payment ? `#TX-${String(payment.idThanhToan).padStart(6, "0")}-VNP` : `#TX-${String(paymentId).padStart(6, "0")}-VNP`;

  return <section className="payment-result-page">
    <div className="payment-result-breadcrumb" aria-label="Đường dẫn">
      <Link to="/">Trang chủ</Link><span>›</span><Link to="/dich-vu">Gói dịch vụ</Link><span>›</span><strong>{success ? "Thanh toán thành công" : failed ? "Thanh toán chưa thành công" : "Xác nhận giao dịch"}</strong>
      <span className="payment-result-order">Mã GD: <strong>{orderCode}</strong></span>
    </div>

    <main className={`payment-result-content${success ? " is-success" : failed ? " is-failed" : " is-pending"}`}>
      <section className="payment-result-card" aria-live="polite">
        <div className={`payment-result-emblem${success ? "" : failed ? " is-failed" : " is-pending"}`}>
          {pending ? <Spinner /> : <MaterialIcon name={success ? "check" : "close"} size={34} />}
          {success && <span className="payment-result-emblem-spark"><MaterialIcon name="verified" size={15} /></span>}
        </div>
        <span className={`payment-result-status${failed ? " is-failed" : pending ? " is-pending" : ""}`}><i />{success ? "Thanh toán thành công" : failed ? "Giao dịch chưa hoàn tất" : error ? "Chưa thể xác nhận" : "Đang xác nhận giao dịch"}</span>
        <h1>{success ? "Giao dịch đã hoàn tất thành công!" : failed ? "Thanh toán chưa thành công" : error ? "Không thể kiểm tra giao dịch" : "Đang xác nhận thanh toán của bạn"}</h1>
        <p className="payment-result-description">{success ? <>Quyền lợi của gói <strong>{payment.tenDichVu}</strong> đã được kích hoạt cho tài khoản của bạn. Bạn đã có thể bắt đầu đăng bán và tối ưu hóa bài đăng ngay bây giờ.</> : failed ? "Giao dịch chưa được ghi nhận thành công. Bạn có thể quay lại trang dịch vụ để chọn gói và thử thanh toán lại." : error ? error : "Cổng thanh toán đang gửi kết quả về hệ thống. Trang sẽ tự động cập nhật ngay khi giao dịch được xác nhận."}</p>
        {payment && <div className="payment-result-receipt"><span>Gói dịch vụ</span><strong>{payment.tenDichVu}</strong><span>Số tiền thanh toán</span><strong>{formatPrice(payment.tongTien)}</strong><span>Mã hóa đơn</span><strong>{orderCode}</strong></div>}
        <div className="payment-result-actions">
          <Link className={success || failed || error ? "payment-result-primary" : "payment-result-secondary"} to="/dich-vu"><MaterialIcon name={failed || error ? "refresh" : "arrow_back"} size={17} /> Quay lại gói dịch vụ</Link>
        </div>
      </section>

      <aside className="payment-result-security"><MaterialIcon name="verified_user" size={18} /><div><strong>{success ? "Giao dịch minh bạch & an toàn 100%" : "Thanh toán được bảo vệ an toàn"}</strong><span>Hệ thống tự động đồng bộ hóa dữ liệu hóa đơn và quyền lợi dịch vụ.</span></div><b>VNPAY</b><b>MoMo</b></aside>
    </main>
  </section>;
}
