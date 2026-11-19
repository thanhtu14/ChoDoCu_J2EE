package com.company.chodocu.service;

import com.company.chodocu.dto.timkiem.LichSuResponse;
import com.company.chodocu.dto.timkiem.PhoBienResponse;
import com.company.chodocu.entity.LichSuTimKiem;
import com.company.chodocu.repository.LichSuTimKiemRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/** Lịch sử tìm kiếm của người dùng và từ khoá phổ biến. */
@Service
public class TimKiemService {
    private static final int SO_NGAY_PHO_BIEN = 30;
    private static final int DO_DAI_TU_KHOA = 255;

    private final LichSuTimKiemRepository lichSu;
    private final NguoiDungRepository nguoiDungs;

    public TimKiemService(LichSuTimKiemRepository lichSu, NguoiDungRepository nguoiDungs) {
        this.lichSu = lichSu;
        this.nguoiDungs = nguoiDungs;
    }

    @Transactional(readOnly = true)
    public List<LichSuResponse> lichSu(int userId, int soLuong) {
        return lichSu.lichSu(userId, PageRequest.of(0, Math.min(Math.max(soLuong, 1), 30))).stream()
                .map(r -> new LichSuResponse((String) r[0], (LocalDateTime) r[1]))
                .toList();
    }

    /** Xoá một từ khoá (nếu truyền tuKhoa) hoặc toàn bộ lịch sử. */
    @Transactional
    public void xoa(int userId, String tuKhoa) {
        if (tuKhoa == null || tuKhoa.isBlank()) lichSu.xoaTatCa(userId);
        else lichSu.xoa(userId, tuKhoa.trim());
    }

    /** Từ khoá được tìm nhiều nhất trong 30 ngày. */
    @Transactional(readOnly = true)
    public List<PhoBienResponse> phoBien(int soLuong) {
        return lichSu.phoBien(LocalDateTime.now().minusDays(SO_NGAY_PHO_BIEN),
                        PageRequest.of(0, Math.min(Math.max(soLuong, 1), 20))).stream()
                .map(r -> new PhoBienResponse((String) r[0], ((Number) r[1]).longValue()))
                .toList();
    }

    /** Lưu từ khoá vào lịch sử; bỏ qua nếu chưa đăng nhập, trùng lần tìm ngay trước đó hoặc người dùng không tồn tại. */
    @Transactional
    public void ghiLichSu(Integer userId, String term) {
        if (userId == null || term == null || term.isEmpty()) return;
        String tu = term.length() > DO_DAI_TU_KHOA ? term.substring(0, DO_DAI_TU_KHOA) : term;
        boolean trungLanTruoc = lichSu.findFirstByNguoiDung_IdOrderByNgayTaoDesc(userId)
                .map(l -> l.getTuKhoa().equalsIgnoreCase(tu)).orElse(false);
        if (trungLanTruoc || !nguoiDungs.existsById(userId)) return;
        LichSuTimKiem item = new LichSuTimKiem();
        item.setNguoiDung(nguoiDungs.getReferenceById(userId));
        item.setTuKhoa(tu);
        lichSu.save(item);
    }
}
