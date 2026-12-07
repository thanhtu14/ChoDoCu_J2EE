package com.company.chodocu.service;

import com.company.chodocu.dto.dichvu.DichVuRequest;
import com.company.chodocu.dto.dichvu.DichVuResponse;
import com.company.chodocu.entity.DichVu;
import com.company.chodocu.repository.DichVuRepository;
import com.company.chodocu.repository.ThanhToanRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.dto.dichvu.ThongKeDoanhThuResponse;
import com.company.chodocu.enums.TrangThaiThanhToan;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashMap;

@Service
public class DichVuService {
    private final DichVuRepository repository;
    private final ThanhToanRepository thanhToanRepository;
    private final NguoiDungRepository nguoiDungRepository;

    public DichVuService(DichVuRepository repository, ThanhToanRepository thanhToanRepository,
            NguoiDungRepository nguoiDungRepository) {
        this.repository = repository;
        this.thanhToanRepository = thanhToanRepository;
        this.nguoiDungRepository = nguoiDungRepository;
    }

    @Transactional(readOnly = true)
    public ThongKeDoanhThuResponse.SoSanhDoanhThu doanhThuNam(int nam) {
        BigDecimal current = (BigDecimal) doanhThuTrongKhoang(LocalDate.of(nam, 1, 1), LocalDate.of(nam + 1, 1, 1))[0];
        BigDecimal previous = (BigDecimal) doanhThuTrongKhoang(LocalDate.of(nam - 1, 1, 1), LocalDate.of(nam, 1, 1))[0];
        return new ThongKeDoanhThuResponse.SoSanhDoanhThu(current, previous, phanTramThayDoi(current, previous));
    }

    @Transactional(readOnly = true)
    public ThongKeDoanhThuResponse.SoSanhDoanhThu doanhThuThang(YearMonth thang) {
        BigDecimal current = (BigDecimal) doanhThuTrongKhoang(thang.atDay(1), thang.plusMonths(1).atDay(1))[0];
        YearMonth previousYear = thang.minusYears(1);
        BigDecimal previous = (BigDecimal) doanhThuTrongKhoang(previousYear.atDay(1), previousYear.plusMonths(1).atDay(1))[0];
        return new ThongKeDoanhThuResponse.SoSanhDoanhThu(current, previous, phanTramThayDoi(current, previous));
    }

    @Transactional(readOnly = true)
    public ThongKeDoanhThuResponse.SoSanhGiaTriDon giaTriDonTrungBinh(YearMonth thang) {
        Object[] current = doanhThuTrongKhoang(thang.atDay(1), thang.plusMonths(1).atDay(1));
        YearMonth previousMonth = thang.minusYears(1);
        Object[] previous = doanhThuTrongKhoang(previousMonth.atDay(1), previousMonth.plusMonths(1).atDay(1));
        BigDecimal currentAverage = trungBinh((BigDecimal) current[0], (Long) current[1]);
        BigDecimal previousAverage = trungBinh((BigDecimal) previous[0], (Long) previous[1]);
        return new ThongKeDoanhThuResponse.SoSanhGiaTriDon(currentAverage, previousAverage,
                phanTramThayDoi(currentAverage, previousAverage), (Long) current[1], (Long) previous[1]);
    }

    @Transactional(readOnly = true)
    public ThongKeDoanhThuResponse.NguoiDungDangKy nguoiDungDangKyGoi() {
        long buyers = thanhToanRepository.countDistinctServiceBuyers(TrangThaiThanhToan.THANH_CONG);
        long allUsers = nguoiDungRepository.count();
        double percent = allUsers == 0 ? 0 : BigDecimal.valueOf(buyers).multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(allUsers), 1, RoundingMode.HALF_UP).doubleValue();
        return new ThongKeDoanhThuResponse.NguoiDungDangKy(buyers, allUsers, percent);
    }

    @Transactional(readOnly = true)
    public ThongKeDoanhThuResponse.BangDoanhThu bangDoanhThu(int nam, Integer serviceId) {
        LocalDate yearStart = LocalDate.of(nam, 1, 1);
        LocalDate yearEnd = yearStart.plusYears(1);
        // Lấy thêm tháng 12 năm trước để tính tăng trưởng cho tháng 1.
        List<Object[]> rows = thanhToanRepository.summarizeServiceRevenueByMonth(TrangThaiThanhToan.THANH_CONG,
                yearStart.minusMonths(1).atStartOfDay(), yearEnd.atStartOfDay(), serviceId);
        Map<YearMonth, MonthlyServiceTotals> monthlyTotals = new HashMap<>();
        for (Object[] row : rows) {
            YearMonth key = YearMonth.of(((Number) row[0]).intValue(), ((Number) row[1]).intValue());
            MonthlyServiceTotals totals = monthlyTotals.computeIfAbsent(key, ignored -> new MonthlyServiceTotals());
            totals.revenue = totals.revenue.add(toBigDecimal(row[4]));
            totals.purchases += ((Number) row[5]).longValue();
            long planPurchases = ((Number) row[5]).longValue();
            if (planPurchases > totals.bestSellerPurchases) {
                totals.bestSellerPurchases = planPurchases;
                totals.bestSeller = (String) row[3];
            }
        }
        BigDecimal annualRevenue = BigDecimal.ZERO;
        long annualPurchases = 0;
        for (int month = 1; month <= 12; month++) {
            MonthlyServiceTotals totals = monthlyTotals.get(YearMonth.of(nam, month));
            if (totals != null) {
                annualRevenue = annualRevenue.add(totals.revenue);
                annualPurchases += totals.purchases;
            }
        }
        List<ThongKeDoanhThuResponse.DongDoanhThuThang> result = new ArrayList<>();
        for (int month = 1; month <= 12; month++) {
            YearMonth key = YearMonth.of(nam, month);
            MonthlyServiceTotals current = monthlyTotals.getOrDefault(key, new MonthlyServiceTotals());
            MonthlyServiceTotals previous = monthlyTotals.getOrDefault(key.minusMonths(1), new MonthlyServiceTotals());
            double share = annualRevenue.signum() == 0 ? 0 : current.revenue.multiply(BigDecimal.valueOf(100))
                    .divide(annualRevenue, 1, RoundingMode.HALF_UP).doubleValue();
            result.add(new ThongKeDoanhThuResponse.DongDoanhThuThang(nam, month, current.revenue,
                    current.purchases, current.bestSeller == null ? "Chưa có dữ liệu" : current.bestSeller,
                    phanTramThayDoi(current.revenue, previous.revenue), share));
        }
        return new ThongKeDoanhThuResponse.BangDoanhThu(nam, result, annualRevenue, annualPurchases);
    }

    private Object[] doanhThuTrongKhoang(LocalDate from, LocalDate to) {
        Object[] row = thanhToanRepository.summarizeServiceRevenueBetween(TrangThaiThanhToan.THANH_CONG,
                from.atStartOfDay(), to.atStartOfDay(), null).get(0);
        return new Object[] { toBigDecimal(row[0]), ((Number) row[1]).longValue() };
    }

    private BigDecimal trungBinh(BigDecimal revenue, long purchases) {
        return purchases == 0 ? BigDecimal.ZERO : revenue.divide(BigDecimal.valueOf(purchases), 2, RoundingMode.HALF_UP);
    }

    private double phanTramThayDoi(BigDecimal current, BigDecimal previous) {
        if (previous.signum() == 0) return current.signum() == 0 ? 0 : 100;
        return current.subtract(previous).multiply(BigDecimal.valueOf(100))
                .divide(previous, 1, RoundingMode.HALF_UP).doubleValue();
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value instanceof BigDecimal decimal) return decimal;
        if (value instanceof Number number) return BigDecimal.valueOf(number.doubleValue());
        return value == null ? BigDecimal.ZERO : new BigDecimal(value.toString());
    }

    private static class MonthlyServiceTotals {
        private BigDecimal revenue = BigDecimal.ZERO;
        private long purchases;
        private String bestSeller;
        private long bestSellerPurchases;
    }

    @Transactional(readOnly = true)
    public List<DichVuResponse> danhSachHoatDong() {
        return repository.findAllByTrangThaiOrderByIdAsc("HoatDong").stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<DichVuResponse> danhSachQuanTri() {
        return repository.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public long tongLuotMuaQuanTri() {
        // Dùng các giao dịch thành công và đếm distinct lượt mua để tránh đếm trùng khi có nhiều lần thanh toán.
        List<Object[]> rows = thanhToanRepository.summarizeSuccessfulServicePurchases(TrangThaiThanhToan.THANH_CONG);
        return rows.stream().mapToLong(row -> ((Number) row[2]).longValue()).sum();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> goiUaChuongQuanTri() {
        List<Object[]> rows = thanhToanRepository.summarizeSuccessfulServicePurchases(TrangThaiThanhToan.THANH_CONG);
        Map<Integer, Long> purchasesByService = new LinkedHashMap<>();
        rows.forEach(row -> purchasesByService.put((Integer) row[0], ((Number) row[2]).longValue()));
        return Map.of(
                "mostPopularService", rows.isEmpty() ? "Chưa có dữ liệu" : rows.get(0)[1],
                "purchasesByService", purchasesByService);
    }

    @Transactional
    public DichVuResponse tao(DichVuRequest request) {
        DichVu service = new DichVu();
        apply(service, request);
        service.setTrangThai("HoatDong");
        return toDto(repository.save(service));
    }

    @Transactional
    public DichVuResponse capNhat(Integer id, DichVuRequest request) {
        DichVu service = timTheoId(id);
        apply(service, request);
        return toDto(repository.save(service));
    }

    @Transactional
    public void ngungBan(Integer id) {
        DichVu service = timTheoId(id);
        // DELETE là xóa mềm: lần gọi tiếp theo sẽ bật/tắt trạng thái, không xóa bản ghi.
        service.setTrangThai("HoatDong".equals(service.getTrangThai()) ? "NgungHoatDong" : "HoatDong");
        repository.save(service);
    }

    private DichVu timTheoId(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy gói dịch vụ."));
    }

    private void apply(DichVu service, DichVuRequest request) {
        service.setTenDichVu(request.tenDichVu().trim());
        service.setGia(request.gia());
        service.setThoiGianDichVu(request.thoiGianDichVu());
        service.setLuotDay(request.luotDay());
        service.setLuotDang(request.luotDang());
    }

    private DichVuResponse toDto(DichVu service) {
        return new DichVuResponse(service.getId(), service.getTenDichVu(), service.getGia(), service.getThoiGianDichVu(),
                service.getLuotDay(), service.getLuotDang(), service.getNgayTao(), service.getTrangThai());
    }
}
