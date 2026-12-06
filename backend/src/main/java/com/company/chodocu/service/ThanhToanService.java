package com.company.chodocu.service;

import com.company.chodocu.dto.thanhtoan.TaoThanhToanRequest;
import com.company.chodocu.dto.thanhtoan.ThanhToanResponse;
import com.company.chodocu.dto.thanhtoan.GiaoDichAdminResponse;
import com.company.chodocu.dto.thanhtoan.ThongKeThanhToanAdminResponse;
import com.company.chodocu.entity.*;
import com.company.chodocu.enums.TrangThaiMuaDichVu;
import com.company.chodocu.enums.TrangThaiThanhToan;
import com.company.chodocu.payment.*;
import com.company.chodocu.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.time.LocalDate;
import java.math.RoundingMode;
import java.util.UUID;
import java.util.ArrayList;

@Service
public class ThanhToanService {
    public record PaymentDashboard(BigDecimal revenue, double revenueChangePercent, long successfulTransactions,
            long successfulToday) {
    }

    private static final int PAYMENT_WINDOW_MINUTES = 5;
    private static final int PROVIDER_PAYMENT_WINDOW_MINUTES = 15;
    private final ThanhToanRepository paymentRepository;
    private final MuaDichVuRepository purchaseRepository;
    private final PhuongThucThanhToanRepository methodRepository;
    private final DichVuRepository serviceRepository;
    private final NguoiDungRepository userRepository;
    private final PaymentGatewayRegistry gatewayRegistry;

    public ThanhToanService(ThanhToanRepository paymentRepository,
            MuaDichVuRepository purchaseRepository,
            PhuongThucThanhToanRepository methodRepository,
            DichVuRepository serviceRepository,
            NguoiDungRepository userRepository,
            PaymentGatewayRegistry gatewayRegistry) {
        this.paymentRepository = paymentRepository;
        this.purchaseRepository = purchaseRepository;
        this.methodRepository = methodRepository;
        this.serviceRepository = serviceRepository;
        this.userRepository = userRepository;
        this.gatewayRegistry = gatewayRegistry;
    }

    @Transactional(readOnly = true)
    public PaymentDashboard dashboardQuanTri(LocalDate from, LocalDate to) {
        LocalDate today = LocalDate.now();

        LocalDate start = from == null
                ? today.with(java.time.DayOfWeek.MONDAY)
                : from;

        LocalDate end = to == null
                ? start.plusDays(7)
                : to.plusDays(1);

        if (!end.isAfter(start))
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian không hợp lệ.");

        LocalDateTime fromTime = start.atStartOfDay();
        LocalDateTime toTime = end.atStartOfDay();

        long periodDays = java.time.Duration
                .between(fromTime, toTime)
                .toDays();

        LocalDate lastDay = end.minusDays(1);

        boolean calendarYear = start.getMonthValue() == 1
                && start.getDayOfMonth() == 1
                && lastDay.getMonthValue() == 12
                && lastDay.getDayOfMonth() == 31;

        boolean calendarMonth = start.getDayOfMonth() == 1
                && lastDay.getDayOfMonth() == lastDay.lengthOfMonth();

        LocalDateTime previousFrom = calendarYear
                ? fromTime.minusYears(1)
                : calendarMonth ? fromTime.minusMonths(1) : fromTime.minusDays(periodDays);

        Object[] current = paymentSummaryRow(fromTime, toTime);
        Object[] previous = paymentSummaryRow(previousFrom, fromTime);

        BigDecimal revenue = toBigDecimal(current[0]);
        BigDecimal before = toBigDecimal(previous[0]);

        // Đổi tên biến để tránh trùng với LocalDate today
        LocalDateTime todayStart = today.atStartOfDay();

        Object[] todaySummary = paymentSummaryRow(
                todayStart,
                todayStart.plusDays(1));

        double change = before.signum() == 0
                ? (revenue.signum() == 0 ? 0 : 100)
                : revenue.subtract(before)
                        .multiply(BigDecimal.valueOf(100))
                        .divide(before, 1, RoundingMode.HALF_UP)
                        .doubleValue();

        return new PaymentDashboard(
                revenue,
                change,
                ((Number) current[1]).longValue(),
                ((Number) todaySummary[1]).longValue());
    }

    private Object[] paymentSummaryRow(LocalDateTime from, LocalDateTime to) {
        return paymentRepository.summarizeSuccessfulBetween(from, to).stream().findFirst()
                .orElseGet(() -> new Object[] { BigDecimal.ZERO, 0L });
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value instanceof BigDecimal decimal)
            return decimal;
        if (value instanceof Number number)
            return BigDecimal.valueOf(number.doubleValue());
        return value == null ? BigDecimal.ZERO : new BigDecimal(value.toString());
    }

    /** KPI giao dịch thành công và tổng doanh thu tích lũy; tăng trưởng so sánh tháng này với tháng trước. */
    @Transactional(readOnly = true)
    public ThongKeThanhToanAdminResponse.ThanhCong thongKeThanhCongQuanTri() {
        Object[] totals = paymentRepository.summarizeAllSuccessfulPayments(TrangThaiThanhToan.THANH_CONG).get(0);
        long transactionCount = ((Number) totals[0]).longValue();
        BigDecimal allTimeRevenue = toBigDecimal(totals[1]);

        LocalDate today = LocalDate.now();
        LocalDate currentMonthStart = today.withDayOfMonth(1);
        LocalDate nextMonthStart = currentMonthStart.plusMonths(1);
        LocalDate previousMonthStart = currentMonthStart.minusMonths(1);
        BigDecimal currentMonthRevenue = toBigDecimal(paymentSummaryRow(
                currentMonthStart.atStartOfDay(), nextMonthStart.atStartOfDay())[0]);
        BigDecimal previousMonthRevenue = toBigDecimal(paymentSummaryRow(
                previousMonthStart.atStartOfDay(), currentMonthStart.atStartOfDay())[0]);
        double change = percentChange(currentMonthRevenue, previousMonthRevenue);

        return new ThongKeThanhToanAdminResponse.ThanhCong(transactionCount, allTimeRevenue, change);
    }

    /** KPI số giao dịch chờ và tổng số tiền đang chờ xử lý trên toàn hệ thống. */
    @Transactional(readOnly = true)
    public ThongKeThanhToanAdminResponse.DangCho thongKeDangChoQuanTri() {
        Object[] totals = paymentRepository.summarizeAllPendingPayments(TrangThaiThanhToan.CHO_XU_LY).get(0);
        return new ThongKeThanhToanAdminResponse.DangCho(
                ((Number) totals[0]).longValue(), toBigDecimal(totals[1]));
    }

    /** KPI giao dịch thất bại; trạng thái hoàn tiền chưa tồn tại trong dữ liệu backend hiện tại. */
    @Transactional(readOnly = true)
    public ThongKeThanhToanAdminResponse.ThatBaiHoanTien thongKeThatBaiHoanTienQuanTri() {
        long failedCount = paymentRepository.countByTrangThai(TrangThaiThanhToan.THAT_BAI);
        long allCount = paymentRepository.count();
        double failureRate = allCount == 0 ? 0 : BigDecimal.valueOf(failedCount)
                .multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(allCount), 2, RoundingMode.HALF_UP)
                .doubleValue();
        return new ThongKeThanhToanAdminResponse.ThatBaiHoanTien(failedCount, allCount, failureRate, false);
    }

    /** KPI phương thức thanh toán được sử dụng nhiều nhất và tỷ trọng trên toàn bộ giao dịch. */
    @Transactional(readOnly = true)
    public ThongKeThanhToanAdminResponse.CongPhoBien thongKeCongPhoBienQuanTri() {
        List<Object[]> rows = paymentRepository.countPaymentsByMethod();
        long allCount = paymentRepository.count();
        if (rows.isEmpty() || allCount == 0) {
            return new ThongKeThanhToanAdminResponse.CongPhoBien("Chưa có dữ liệu", 0, allCount, 0);
        }
        String mostPopularName = (String) rows.get(0)[0];
        long mostPopularCount = ((Number) rows.get(0)[1]).longValue();
        double share = BigDecimal.valueOf(mostPopularCount).multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(allCount), 1, RoundingMode.HALF_UP).doubleValue();
        return new ThongKeThanhToanAdminResponse.CongPhoBien(mostPopularName, mostPopularCount, allCount, share);
    }

    /** Danh sách toàn bộ giao dịch, sắp xếp mới nhất trước; frontend tự tìm kiếm, lọc và phân trang. */
    @Transactional(readOnly = true)
    public List<GiaoDichAdminResponse> danhSachQuanTri() {
        List<ThanhToan> payments = paymentRepository.findAllDetailedForAdmin();
        List<GiaoDichAdminResponse> result = new ArrayList<>();
        for (ThanhToan payment : payments) {
            result.add(toAdminResponse(payment));
        }
        return result;
    }

    private GiaoDichAdminResponse toAdminResponse(ThanhToan payment) {
        MuaDichVu purchase = payment.getMuaDichVu();
        NguoiDung user = purchase.getNguoiDung();
        DichVu service = purchase.getDichVu();
        return new GiaoDichAdminResponse(payment.getId(), purchase.getId(), payment.getMaGiaoDichNgoai(),
                payment.getMaGiaoDichCongTT(), payment.getMaPhanHoiCongTT(), user.getId(), user.getHoTen(),
                user.getSoDienThoai(), user.getEmail(), service.getId(), service.getTenDichVu(), payment.getTongTien(),
                payment.getPhuongThucThanhToan().getTenPhuongThuc(), payment.getNgayTao(), payment.getNgayThanhToan(),
                payment.getNgayHetHanThanhToan(), payment.getTrangThai().getMa(), purchase.getTrangThai().getMa());
    }

    private double percentChange(BigDecimal current, BigDecimal previous) {
        if (previous.signum() == 0) {
            return current.signum() == 0 ? 0 : 100;
        }
        return current.subtract(previous).multiply(BigDecimal.valueOf(100))
                .divide(previous, 1, RoundingMode.HALF_UP).doubleValue();
    }

    @Transactional
    public ThanhToanResponse tao(Integer userId, TaoThanhToanRequest request, String ipAddress) {
        String provider = normalize(request.providerCode());
        PaymentGateway gateway = gatewayRegistry.get(provider);
        gateway.validateConfiguration();
        NguoiDung user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Không tìm thấy người dùng."));
        DichVu service = serviceRepository.findById(request.idDichVu())
                .filter(d -> "HoatDong".equalsIgnoreCase(d.getTrangThai()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Gói dịch vụ không tồn tại hoặc đã ngừng bán."));
        PhuongThucThanhToan method = methodRepository.findByTenPhuongThucIgnoreCaseAndTrangThai(
                provider.equals("VNPAY") ? "VNPay" : "MoMo", "HoatDong")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Phương thức thanh toán chưa được kích hoạt."));

        List<ThanhToan> reusable = paymentRepository.findReusablePending(userId, service.getId(), method.getId(),
                TrangThaiThanhToan.CHO_XU_LY, LocalDateTime.now());
        if (!reusable.isEmpty()) {
            ThanhToan existing = reusable.get(0);
            return toResponse(existing, gateway.createPayment(existing, null, ipAddress));
        }

        LocalDateTime now = LocalDateTime.now();
        MuaDichVu purchase = new MuaDichVu();
        purchase.setDichVu(service);
        purchase.setNguoiDung(user);
        purchase.setNgayMua(now);
        purchase.setTrangThai(TrangThaiMuaDichVu.CHO_THANH_TOAN);
        purchaseRepository.saveAndFlush(purchase);
        ThanhToan payment = new ThanhToan();
        payment.setMuaDichVu(purchase);
        payment.setPhuongThucThanhToan(method);
        payment.setTongTien(service.getGia());
        payment.setTrangThai(TrangThaiThanhToan.CHO_XU_LY);
        // Chưa bật cửa sổ 5 phút ở đây: người dùng còn đang ở cổng thanh toán.
        payment.setNgayTao(now);
        payment.setNgayHetHanThanhToan(null);
        payment.setMaGiaoDichNgoai("CDC" + UUID.randomUUID().toString().replace("-", "").substring(0, 24));
        paymentRepository.saveAndFlush(payment);
        String url = gateway.createPayment(payment, null, ipAddress);
        return toResponse(payment, url);
    }

    @Transactional
    public ThanhToanResponse tiepTuc(Integer userId, Integer paymentId, String ipAddress) {
        ThanhToan payment = getOwnedForUpdate(paymentId, userId);
        expireIfNeeded(payment);
        if (payment.getTrangThai() != TrangThaiThanhToan.CHO_XU_LY)
            return toResponse(payment, null);
        if (payment.getNgayHetHanThanhToan() == null)
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Hãy quay lại trang dịch vụ để bắt đầu thời gian tiếp tục thanh toán.");
        PaymentGateway gateway = gatewayFor(payment);
        return toResponse(payment, gateway.createPayment(payment, null, ipAddress));
    }

    @Transactional
    public ThanhToanResponse batDauCuaSoTiepTuc(Integer userId, Integer paymentId) {
        ThanhToan payment = getOwnedForUpdate(paymentId, userId);
        if (payment.getTrangThai() == TrangThaiThanhToan.CHO_XU_LY) {
            LocalDateTime now = LocalDateTime.now();
            if (payment.getNgayHetHanThanhToan() == null) {
                payment.setNgayHetHanThanhToan(now.plusMinutes(PAYMENT_WINDOW_MINUTES));
            } else if (!payment.getNgayHetHanThanhToan().isAfter(now)) {
                markFailed(payment, "EXPIRED");
            }
        }
        return toResponse(payment, null);
    }

    @Transactional
    public ThanhToanResponse trangThai(Integer userId, Integer paymentId) {
        ThanhToan payment = getOwnedForUpdate(paymentId, userId);
        expireIfNeeded(payment);
        return toResponse(payment, null);
    }

    @Transactional(readOnly = true)
    public List<ThanhToanResponse> dangCho(Integer userId) {
        return paymentRepository.findPendingByUser(userId, TrangThaiThanhToan.CHO_XU_LY).stream()
                .map(p -> toResponse(p, null)).toList();
    }

    @Transactional(readOnly = true)
    public List<ThanhToanResponse> lichSu(Integer userId) {
        return paymentRepository.findHistoryByUser(userId).stream().map(p -> toResponse(p, null)).toList();
    }

    @Transactional
    public void huy(Integer userId, Integer paymentId) {
        ThanhToan payment = getOwnedForUpdate(paymentId, userId);
        if (payment.getTrangThai() == TrangThaiThanhToan.CHO_XU_LY)
            markFailed(payment, "CANCELLED");
    }

    @Transactional
    public void xuLyVnpayCallback(java.util.Map<String, String> params) {
        PaymentCallbackResult result = gatewayRegistry.get("VNPAY").verifyVnpayCallback(params);
        xuLyKetQuaCallback("VNPAY", result);
    }

    @Transactional
    public void xuLyMomoCallback(java.util.Map<String, Object> payload) {
        PaymentCallbackResult result = gatewayRegistry.get("MOMO").verifyMomoCallback(payload);
        xuLyKetQuaCallback("MOMO", result);
    }

    @Transactional
    @Scheduled(fixedDelayString = "${app.payment.expiry-scan-ms:30000}")
    public void danhDauHoaDonHetHan() {
        for (ThanhToan payment : paymentRepository.findExpired(TrangThaiThanhToan.CHO_XU_LY, LocalDateTime.now())) {
            markFailed(payment, "EXPIRED");
        }
        LocalDateTime activePaymentCutoff = LocalDateTime.now().minusMinutes(PROVIDER_PAYMENT_WINDOW_MINUTES);
        for (ThanhToan payment : paymentRepository.findStaleWithoutResumeWindow(
                TrangThaiThanhToan.CHO_XU_LY, activePaymentCutoff)) {
            markFailed(payment, "PROVIDER_TIMEOUT");
        }
    }

    private void xuLyKetQuaCallback(String provider, PaymentCallbackResult result) {
        if (result.orderReference() == null || result.orderReference().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Callback thiếu mã giao dịch.");
        Integer paymentId = paymentRepository.findByMaGiaoDichNgoai(result.orderReference()).map(ThanhToan::getId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn."));
        ThanhToan payment = paymentRepository.findDetailedByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn."));
        if (!provider.equals(normalize(payment.getPhuongThucThanhToan().getTenPhuongThuc())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cổng thanh toán không khớp hóa đơn.");
        if (result.amount() == null || result.amount().compareTo(payment.getTongTien()) != 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số tiền callback không khớp hóa đơn.");

        // Callback thành công hợp lệ vẫn được nhận nếu cổng gửi trễ sau khi hóa đơn vừa
        // hết hạn/hủy;
        // nhờ đó không mất giao dịch đã thực sự thu tiền. Cập nhật trạng thái thành
        // công chỉ một lần.
        if (result.success()) {
            if (payment.getTrangThai() == TrangThaiThanhToan.THANH_CONG)
                return;
            payment.setTrangThai(TrangThaiThanhToan.THANH_CONG);
            payment.setMaGiaoDichCongTT(result.providerTransactionId());
            payment.setMaPhanHoiCongTT(result.responseCode());
            payment.setNgayThanhToan(LocalDateTime.now());
            MuaDichVu purchase = payment.getMuaDichVu();
            purchase.setTrangThai(TrangThaiMuaDichVu.HOAT_DONG);
            purchase.setNgayHetHan(LocalDateTime.now().plusDays(purchase.getDichVu().getThoiGianDichVu()));
            NguoiDung user = purchase.getNguoiDung();
            user.setLuotDang(user.getLuotDang() + purchase.getDichVu().getLuotDang());
            user.setLuotDay(user.getLuotDay() + purchase.getDichVu().getLuotDay());
        } else if (payment.getTrangThai() == TrangThaiThanhToan.CHO_XU_LY) {
            payment.setMaGiaoDichCongTT(result.providerTransactionId());
            markFailed(payment, result.responseCode());
        }
    }

    private void expireIfNeeded(ThanhToan payment) {
        if (payment.getTrangThai() == TrangThaiThanhToan.CHO_XU_LY
                && payment.getNgayHetHanThanhToan() != null
                && !payment.getNgayHetHanThanhToan().isAfter(LocalDateTime.now()))
            markFailed(payment, "EXPIRED");
    }

    private void markFailed(ThanhToan payment, String reason) {
        payment.setTrangThai(TrangThaiThanhToan.THAT_BAI);
        payment.setMaPhanHoiCongTT(reason);
        if (payment.getMuaDichVu().getTrangThai() == TrangThaiMuaDichVu.CHO_THANH_TOAN)
            payment.getMuaDichVu().setTrangThai(TrangThaiMuaDichVu.HET_HAN);
    }

    private ThanhToan getOwnedForUpdate(Integer paymentId, Integer userId) {
        ThanhToan payment = paymentRepository.findDetailedByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn."));
        if (!payment.getMuaDichVu().getNguoiDung().getId().equals(userId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền truy cập hóa đơn này.");
        return payment;
    }

    private PaymentGateway gatewayFor(ThanhToan payment) {
        return gatewayRegistry.get(normalize(payment.getPhuongThucThanhToan().getTenPhuongThuc()));
    }

    private ThanhToanResponse toResponse(ThanhToan payment, String url) {
        MuaDichVu purchase = payment.getMuaDichVu();
        return new ThanhToanResponse(payment.getId(), purchase.getId(), purchase.getNguoiDung().getId(),
                purchase.getDichVu().getId(), purchase.getDichVu().getTenDichVu(), payment.getTongTien(),
                purchase.getNgayMua(), payment.getNgayHetHanThanhToan(),
                normalize(payment.getPhuongThucThanhToan().getTenPhuongThuc()),
                payment.getTrangThai().getMa(), purchase.getTrangThai().getMa(), url);
    }

    private static String normalize(String provider) {
        String value = provider == null ? "" : provider.trim().toUpperCase(Locale.ROOT);
        if (value.equals("MOMO"))
            return "MOMO";
        if (value.equals("VNPAY"))
            return "VNPAY";
        return value;
    }
}
