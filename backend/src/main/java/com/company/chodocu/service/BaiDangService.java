package com.company.chodocu.service;

import com.company.chodocu.dto.baidang.BaiDangResponse;
import com.company.chodocu.dto.baidang.TimKiemBaiDangRequest;
import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.entity.BaiDang;
import com.company.chodocu.entity.DanhMuc;
import com.company.chodocu.enums.TrangThaiBaiDang;
import com.company.chodocu.repository.BaiDangRepository;
import com.company.chodocu.repository.BaiDangSpecs;
import com.company.chodocu.repository.DanhMucRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.*;

@Service
public class BaiDangService {
    /** Các kiểu sắp xếp hỗ trợ ở trang tìm kiếm. */
    private static final Map<String, Sort> SAP_XEP = Map.of(
            "uuTien", Sort.by(Sort.Direction.DESC, "uuTien").and(Sort.by(Sort.Direction.DESC, "ngayDang")),
            "moiNhat", Sort.by(Sort.Direction.DESC, "ngayDang"),
            "cuNhat", Sort.by(Sort.Direction.ASC, "ngayDang"),
            "giaTang", Sort.by(Sort.Direction.ASC, "sanPham.giaTien").and(Sort.by(Sort.Direction.DESC, "ngayDang")),
            "giaGiam", Sort.by(Sort.Direction.DESC, "sanPham.giaTien").and(Sort.by(Sort.Direction.DESC, "ngayDang")),
            "xemNhieu", Sort.by(Sort.Direction.DESC, "luotXem").and(Sort.by(Sort.Direction.DESC, "ngayDang")));

    private final BaiDangRepository repository;
    private final DanhMucRepository danhMucs;
    private final TimKiemService timKiemService;

    public BaiDangService(BaiDangRepository repository, DanhMucRepository danhMucs, TimKiemService timKiemService) {
        this.repository = repository;
        this.danhMucs = danhMucs;
        this.timKiemService = timKiemService;
    }

    /**
     * Tìm kiếm tin công khai. Nếu userId khác null và tìm theo từ khoá (trang 1, có kết quả)
     * thì từ khoá được lưu vào lịch sử tìm kiếm.
     */
    @Transactional
    public PagedResponse<BaiDangResponse> timKiem(Integer userId, TimKiemBaiDangRequest req) {
        String term = req.tuKhoa() == null ? "" : String.join(" ", BaiDangSpecs.tachTu(req.tuKhoa()));
        BigDecimal giaTu = req.giaTu();
        BigDecimal giaDen = req.giaDen();
        if (giaTu != null && giaDen != null && giaTu.compareTo(giaDen) > 0) {
            BigDecimal tmp = giaTu; giaTu = giaDen; giaDen = tmp;
        }

        Specification<BaiDang> spec = BaiDangSpecs.congKhai();
        if (req.idDanhMuc() != null) spec = spec.and(BaiDangSpecs.thuocDanhMuc(danhMucVaCon(req.idDanhMuc())));
        if (req.idThanhPho() != null) spec = spec.and(BaiDangSpecs.thanhPho(req.idThanhPho()));
        if (req.idPhuongXa() != null) spec = spec.and(BaiDangSpecs.phuongXa(req.idPhuongXa()));
        if (giaTu != null && giaTu.signum() > 0) spec = spec.and(BaiDangSpecs.giaTu(giaTu));
        if (giaDen != null) spec = spec.and(BaiDangSpecs.giaDen(giaDen));
        if (req.trongNgay() != null && req.trongNgay() > 0)
            spec = spec.and(BaiDangSpecs.dangTrongNgay(Math.min(req.trongNgay(), 3650)));
        if (Boolean.TRUE.equals(req.coThuongLuong())) spec = spec.and(BaiDangSpecs.coThuongLuong());
        boolean phuHop = "phuHop".equals(req.sapXep()) && !term.isEmpty();
        if (!term.isEmpty()) spec = spec.and(BaiDangSpecs.tuKhoa(term, phuHop));

        // "phuHop": thứ tự do Specification đặt (điểm phù hợp), nên không truyền Sort.
        Sort sort = phuHop ? Sort.unsorted() : SAP_XEP.getOrDefault(req.sapXep(), SAP_XEP.get("uuTien"));
        PagedResponse<BaiDangResponse> ketQua = search(spec, req.page(), req.pageSize(), sort);
        // Chỉ lưu lịch sử khi có kết quả, để từ khoá gõ nhầm không lọt vào lịch sử / "tìm kiếm phổ biến".
        if (!term.isEmpty() && req.page() <= 1 && ketQua.totalCount() > 0) timKiemService.ghiLichSu(userId, term);
        return ketQua;
    }

    /** Gợi ý tiêu đề khi đang gõ. */
    @Transactional(readOnly = true)
    public List<String> goiY(String q, int soLuong) {
        if (q == null || q.trim().length() < 2) return List.of();
        int limit = Math.min(Math.max(soLuong, 1), 15);
        return repository.findAll(BaiDangSpecs.congKhai().and(BaiDangSpecs.tuKhoa(q, true)),
                        PageRequest.of(0, limit * 2))
                .getContent().stream().map(BaiDang::getTieuDe).distinct().limit(limit).toList();
    }

    @Transactional(readOnly = true)
    public List<BaiDangResponse> noiBat(int soLuong) {
        int limit = Math.min(Math.max(soLuong, 1), 50);
        return repository.findAll(BaiDangSpecs.congKhai(), PageRequest.of(0, limit,
                        Sort.by(Sort.Direction.DESC, "uuTien").and(Sort.by(Sort.Direction.DESC, "ngayDang"))))
                .getContent().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<BaiDangResponse> cuaToi(int userId, int page, int pageSize) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(pageSize, 1), 100);
        var result = repository.findAllByNguoiDang_IdOrderByNgayDangDesc(userId, PageRequest.of(safePage - 1, safeSize));
        return PagedResponse.of(result, this::toDto, safePage, safeSize);
    }

    @Transactional(readOnly = true)
    public BaiDangResponse chiTiet(Integer id) {
        BaiDang post = repository.findById(id)
                .filter(p -> p.getTrangThai() == TrangThaiBaiDang.DA_DUYET)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài đăng."));
        return toDto(post);
    }

    /** id danh mục và toàn bộ danh mục con cháu của nó. */
    private Set<Integer> danhMucVaCon(Integer idDanhMuc) {
        Map<Integer, List<Integer>> con = new HashMap<>();
        for (DanhMuc dm : danhMucs.findAll()) {
            if (dm.getDanhMucCha() != null) con.computeIfAbsent(dm.getDanhMucCha().getId(), k -> new ArrayList<>()).add(dm.getId());
        }
        Set<Integer> ketQua = new LinkedHashSet<>();
        Deque<Integer> hangDoi = new ArrayDeque<>(List.of(idDanhMuc));
        while (!hangDoi.isEmpty()) {
            Integer id = hangDoi.poll();
            if (ketQua.add(id)) hangDoi.addAll(con.getOrDefault(id, List.of()));
        }
        return ketQua;
    }

    private PagedResponse<BaiDangResponse> search(Specification<BaiDang> specification, int page, int pageSize, Sort sort) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(pageSize, 1), 100);
        var result = repository.findAll(specification, PageRequest.of(safePage - 1, safeSize, sort));
        return PagedResponse.of(result, this::toDto, safePage, safeSize);
    }

    private BaiDangResponse toDto(BaiDang post) {
        return new BaiDangResponse(post.getId(), post.getTieuDe(), post.getNoiDung(), post.getSanPham().getTenSanPham(),
                post.getSanPham().getGiaTien(), post.getDiaChi(), post.getDiaChiChiTiet(), post.getNgayDang(),
                post.getTrangThai().getMa(), post.getNguoiDang().getId(),
                post.getNguoiDang().getHoTen(), post.getDanhMuc().getTenDanhMuc(), post.getThanhPho().getTenThanhPho(), post.danhSachAnh(),
                post.getMaTin(), post.getPhuongXa() == null ? null : post.getPhuongXa().getTenPhuongXa(),
                post.getLuotXem(), post.isCoThuongLuong(), post.getUuTien() != null);
    }
}
