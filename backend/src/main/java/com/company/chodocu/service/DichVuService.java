package com.company.chodocu.service;

import com.company.chodocu.dto.dichvu.DichVuRequest;
import com.company.chodocu.dto.dichvu.DichVuResponse;
import com.company.chodocu.entity.DichVu;
import com.company.chodocu.repository.DichVuRepository;
import com.company.chodocu.repository.ThanhToanRepository;
import com.company.chodocu.enums.TrangThaiThanhToan;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DichVuService {
    private final DichVuRepository repository;
    private final ThanhToanRepository thanhToanRepository;

    public DichVuService(DichVuRepository repository, ThanhToanRepository thanhToanRepository) {
        this.repository = repository;
        this.thanhToanRepository = thanhToanRepository;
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
