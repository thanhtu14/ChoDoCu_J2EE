package com.company.chodocu.service;

import com.company.chodocu.dto.dichvu.DichVuRequest;
import com.company.chodocu.dto.dichvu.DichVuResponse;
import com.company.chodocu.entity.DichVu;
import com.company.chodocu.repository.DichVuRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DichVuService {
    private final DichVuRepository repository;

    public DichVuService(DichVuRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public List<DichVuResponse> danhSachHoatDong() {
        return repository.findAllByTrangThaiOrderByIdAsc("HoatDong").stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<DichVuResponse> danhSachQuanTri() {
        return repository.findAll().stream().map(this::toDto).toList();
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
        service.setTrangThai("NgungHoatDong");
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
