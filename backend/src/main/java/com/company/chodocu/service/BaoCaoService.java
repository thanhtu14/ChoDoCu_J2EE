package com.company.chodocu.service;

import com.company.chodocu.dto.baocao.BaoCaoResponse;
import com.company.chodocu.dto.baocao.TaoBaoCaoRequest;
import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.entity.BaoCao;
import com.company.chodocu.repository.BaiDangRepository;
import com.company.chodocu.repository.BaoCaoRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class BaoCaoService {
    public record ReportDashboard(long totalCount,long pendingCount,List<BaoCaoResponse> recentReports) {}
    private final BaoCaoRepository reports;
    private final BaiDangRepository posts;
    private final NguoiDungRepository users;

    public BaoCaoService(BaoCaoRepository reports, BaiDangRepository posts, NguoiDungRepository users) {
        this.reports = reports;
        this.posts = posts;
        this.users = users;
    }

    @Transactional(readOnly=true)
    public ReportDashboard dashboardQuanTri(int limit){int size=Math.min(Math.max(limit,1),20);var recent=reports.findAllByOrderByNgayTaoDesc(PageRequest.of(0,size)).getContent().stream().map(this::toDto).toList();return new ReportDashboard(reports.count(),reports.countByTrangThai("ChoXuLy"),recent);}

    @Transactional
    public BaoCaoResponse tao(int userId, TaoBaoCaoRequest request) {
        var user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."));
        var post = posts.findById(request.idBaiDang())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài đăng."));
        BaoCao report = new BaoCao();
        report.setNguoiDung(user);
        report.setBaiDang(post);
        report.setNoiDung(request.noiDung().trim());
        return toDto(reports.save(report));
    }

    @Transactional(readOnly = true)
    public PagedResponse<BaoCaoResponse> danhSach(String trangThai, int page, int pageSize) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(pageSize, 1), 50);
        var pageable = PageRequest.of(safePage - 1, safeSize);
        Page<BaoCao> result;
        if (trangThai == null || trangThai.isBlank()) {
            result = reports.findAllByOrderByNgayTaoDesc(pageable);
        } else if ("ChoXuLy".equals(trangThai)) {
            result = reports.findAllByTrangThaiOrderByNgayTaoDesc("ChoXuLy", pageable);
        } else if ("DaXuLy".equals(trangThai)) {
            result = reports.findAllByTrangThaiNotOrderByNgayTaoDesc("ChoXuLy", pageable);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái báo cáo không hợp lệ.");
        }
        return PagedResponse.of(result, this::toDto, safePage, safeSize);
    }

    @Transactional
    public void xuLy(Integer id, String trangThaiMoi) {
        if (!"DaXuLy".equals(trangThaiMoi))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Báo cáo chỉ có thể được chuyển sang trạng thái đã xử lý.");
        BaoCao report = reports.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy báo cáo."));
        report.setTrangThai(trangThaiMoi);
    }

    private BaoCaoResponse toDto(BaoCao x) {
        return new BaoCaoResponse(x.getId(), x.getBaiDang().getId(), x.getBaiDang().getTieuDe(),
                x.getNguoiDung().getId(), x.getNguoiDung().getHoTen(), x.getNoiDung(), x.getNgayTao(),
                "ChoXuLy".equals(x.getTrangThai()) ? "ChoXuLy" : "DaXuLy");
    }
}
