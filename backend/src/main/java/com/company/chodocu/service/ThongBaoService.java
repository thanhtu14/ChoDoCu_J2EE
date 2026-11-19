package com.company.chodocu.service;

import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.dto.thongbao.ThongBaoResponse;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.entity.ThongBao;
import com.company.chodocu.repository.ThongBaoRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ThongBaoService {
    private static final String CHUA_DOC = "ChuaDoc";
    private static final String DA_DOC = "DaDoc";

    private final ThongBaoRepository repository;

    public ThongBaoService(ThongBaoRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public PagedResponse<ThongBaoResponse> danhSach(int userId, int page, int pageSize) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(pageSize, 1), 50);
        var result = repository.findAllByIdNguoiDung_IdOrderByNgayTaoDesc(userId, PageRequest.of(safePage - 1, safeSize));
        return PagedResponse.of(result, this::toDto, safePage, safeSize);
    }

    @Transactional(readOnly = true)
    public long demChuaDoc(int userId) {
        return repository.countByIdNguoiDung_IdAndTrangThai(userId, CHUA_DOC);
    }

    @Transactional
    public void danhDauDaDoc(int userId, Integer id) {
        ThongBao notification = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy thông báo."));
        if (!notification.getIdNguoiDung().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền với thông báo này.");
        }
        notification.setTrangThai(DA_DOC);
    }

    @Transactional
    public void danhDauTatCaDaDoc(int userId) {
        repository.findAllByIdNguoiDung_IdAndTrangThai(userId, CHUA_DOC).forEach(item -> item.setTrangThai(DA_DOC));
    }

    /** Tạo thông báo chưa đọc cho người dùng (dùng bởi các service khác). */
    @Transactional
    public void tao(NguoiDung nguoiNhan, String tieuDe, String noiDung) {
        ThongBao notification = new ThongBao();
        notification.setIdNguoiDung(nguoiNhan);
        notification.setTieuDe(tieuDe);
        notification.setNoiDung(noiDung);
        notification.setTrangThai(CHUA_DOC);
        repository.save(notification);
    }

    private ThongBaoResponse toDto(ThongBao x) {
        return new ThongBaoResponse(x.getId(), x.getTieuDe(), x.getNoiDung(), x.getNgayTao(), x.getTrangThai());
    }
}
