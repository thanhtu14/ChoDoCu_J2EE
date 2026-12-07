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
import java.time.LocalDateTime;
import java.time.LocalDate;

@Service
public class BaiDangService {
    public record AdminPostItem(Integer id, String maTin, String tieuDe, String tenDanhMuc, String tenNguoiDang,
                                String soDienThoaiLienHe, BigDecimal giaTien, String diaChi, LocalDateTime ngayDang,
                                String trangThai, String anhDaiDien, String noiDung, String moTa,
                                Integer idDanhMuc, Integer idThanhPho) {}
    public record AdminPostStats(long total, long pending, long approved, long rejected, long hidden) {}
    public record BulkStatusResult(int updatedCount) {}
    public record PostDashboard(long activePosts, long currentPeriod, long previousPeriod, double changePercent, List<BaiDangResponse> recentPosts) {}
    public record MonthlyPostCount(String month, long posts) {}
    public record CategoryCount(Integer idDanhMuc, String tenDanhMuc, long count) {}
    public record CategoryChart(List<CategoryCount> categories, long totalPosts) {}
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
    private final ThongBaoService thongBaos;

    public BaiDangService(BaiDangRepository repository, DanhMucRepository danhMucs, TimKiemService timKiemService,
                          ThongBaoService thongBaos) {
        this.repository = repository;
        this.danhMucs = danhMucs;
        this.timKiemService = timKiemService;
        this.thongBaos = thongBaos;
    }

    /**
     * Đổi trạng thái bài đăng; nếu bài vừa được duyệt (từ Chờ duyệt / Từ chối sang Đã duyệt)
     * thì gửi thông báo cho người đăng. Hiện lại tin đã ẩn không tính là duyệt.
     */
    private void doiTrangThai(BaiDang post, TrangThaiBaiDang moi) {
        TrangThaiBaiDang cu = post.getTrangThai();
        post.setTrangThai(moi);
        if (moi == TrangThaiBaiDang.DA_DUYET && (cu == TrangThaiBaiDang.CHO_DUYET || cu == TrangThaiBaiDang.TU_CHOI)) {
            thongBaos.tao(post.getNguoiDang(), "Tin đăng đã được duyệt",
                    "Tin \"" + post.getTieuDe() + "\" (mã " + post.getMaTin() + ") đã được duyệt và đang hiển thị trên Chợ Đồ Cũ.");
        }
    }

    /** Trả về trang bài đăng quản trị theo các bộ lọc hiện có trên màn hình. */
    @Transactional(readOnly = true)
    public PagedResponse<AdminPostItem> danhSachQuanTri(String trangThai, Integer idDanhMuc, Integer idThanhPho,
                                                         String tuKhoa, String sapXep, int page, int pageSize) {
        int safePage = Math.max(page, 1), safeSize = Math.min(Math.max(pageSize, 1), 100);
        if (trangThai != null && !trangThai.isBlank()) parseTrangThai(trangThai);
        Sort sort = "cuNhat".equalsIgnoreCase(sapXep)
                ? Sort.by(Sort.Direction.ASC, "ngayDang")
                : Sort.by(Sort.Direction.DESC, "ngayDang");
        var result = repository.findAll(BaiDangSpecs.quanTri(trangThai, idDanhMuc, idThanhPho, tuKhoa),
                PageRequest.of(safePage - 1, safeSize, sort));
        return PagedResponse.of(result, this::toAdminDto, safePage, safeSize);
    }

    /** Thống kê tổng số bài theo trạng thái để đổ các thẻ và số lượng tab quản trị. */
    @Transactional(readOnly = true)
    public AdminPostStats thongKeQuanTri() {
        long pending = repository.countByTrangThai(TrangThaiBaiDang.CHO_DUYET);
        long approved = repository.countByTrangThai(TrangThaiBaiDang.DA_DUYET);
        long rejected = repository.countByTrangThai(TrangThaiBaiDang.TU_CHOI);
        long hidden = repository.countByTrangThai(TrangThaiBaiDang.DA_AN);
        return new AdminPostStats(pending + approved + rejected + hidden, pending, approved, rejected, hidden);
    }

    /** Lấy chi tiết một bài ở mọi trạng thái cho hộp thoại quản trị. */
    @Transactional(readOnly = true)
    public AdminPostItem chiTietQuanTri(Integer id) {
        BaiDang post = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài đăng."));
        return toAdminDto(post);
    }

    /** Cập nhật trạng thái trực tiếp trong bảng bài đăng theo lựa chọn của quản trị viên. */
    @Transactional
    public AdminPostItem capNhatTrangThaiQuanTri(Integer id, String trangThaiMoi) {
        BaiDang post = layBaiDang(id);
        doiTrangThai(post, parseTrangThai(trangThaiMoi));
        return toAdminDto(post);
    }

    /** Duyệt hoặc từ chối đồng loạt các bài đang chờ duyệt được người quản trị chọn. */
    @Transactional
    public BulkStatusResult capNhatTrangThaiHangLoat(List<Integer> ids, String trangThaiMoi) {
        TrangThaiBaiDang status = parseTrangThai(trangThaiMoi);
        if (status != TrangThaiBaiDang.DA_DUYET && status != TrangThaiBaiDang.TU_CHOI)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thao tác hàng loạt chỉ hỗ trợ duyệt hoặc từ chối.");
        List<Integer> safeIds = ids == null ? List.of() : ids.stream().filter(Objects::nonNull).distinct().toList();
        int updated = 0;
        for (BaiDang post : repository.findAllById(safeIds)) {
            if (post.getTrangThai() == TrangThaiBaiDang.CHO_DUYET) {
                doiTrangThai(post, status);
                updated++;
            }
        }
        return new BulkStatusResult(updated);
    }

    /** Áp dụng một trong các thao tác duyệt/từ chối/ẩn/hiện theo trạng thái hợp lệ hiện tại. */
    @Transactional
    public void thaoTacQuanTri(Integer id, String thaoTac) {
        BaiDang post = layBaiDang(id);
        switch (thaoTac) {
            case "duyet" -> doiTrangThai(post, TrangThaiBaiDang.DA_DUYET);
            case "tu-choi" -> post.setTrangThai(TrangThaiBaiDang.TU_CHOI);
            case "an" -> {
                if (post.getTrangThai() != TrangThaiBaiDang.DA_DUYET)
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ có thể ẩn bài đăng đã duyệt.");
                post.setTrangThai(TrangThaiBaiDang.DA_AN);
            }
            case "hien" -> {
                if (post.getTrangThai() != TrangThaiBaiDang.DA_AN)
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ có thể hiện lại bài đăng đang ẩn.");
                post.setTrangThai(TrangThaiBaiDang.DA_DUYET);
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thao tác bài đăng không hợp lệ.");
        }
    }

    private BaiDang layBaiDang(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài đăng."));
    }

    private TrangThaiBaiDang parseTrangThai(String value) {
        if (value == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái bài đăng không hợp lệ.");
        return switch (value) {
            case "ChoDuyet" -> TrangThaiBaiDang.CHO_DUYET;
            case "DaDuyet" -> TrangThaiBaiDang.DA_DUYET;
            case "TuChoi" -> TrangThaiBaiDang.TU_CHOI;
            case "DaAn" -> TrangThaiBaiDang.DA_AN;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái bài đăng không hợp lệ.");
        };
    }

    private AdminPostItem toAdminDto(BaiDang post) {
        return new AdminPostItem(post.getId(), post.getMaTin(), post.getTieuDe(), post.getDanhMuc().getTenDanhMuc(),
                post.getNguoiDang().getHoTen(), post.getSoDienThoaiLienHe(), post.getSanPham().getGiaTien(),
                post.getDiaChi(), post.getNgayDang(), post.getTrangThai().getMa(), post.anhDaiDien(), post.getNoiDung(),
                post.getMoTa(), post.getDanhMuc().getId(), post.getThanhPho().getId());
    }

    @Transactional(readOnly=true)
    public PostDashboard dashboardQuanTri(LocalDate from, LocalDate to){
        LocalDate today=LocalDate.now();
        LocalDate startDate=from==null?today.with(java.time.DayOfWeek.MONDAY):from;
        LocalDate endDate=to==null?startDate.plusDays(6):to;
        LocalDate endExclusive=endDate.plusDays(1);
        if(!endExclusive.isAfter(startDate)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Khoảng thời gian không hợp lệ.");
        long periodDays=java.time.temporal.ChronoUnit.DAYS.between(startDate,endExclusive);
        LocalDateTime start=startDate.atStartOfDay(), end=endExclusive.atStartOfDay();
        LocalDateTime previous;
        if (startDate.getMonthValue()==1 && startDate.getDayOfMonth()==1 && endDate.getMonthValue()==12 && endDate.getDayOfMonth()==31)
            previous=start.minusYears(1);
        else if (startDate.getDayOfMonth()==1 && endDate.plusDays(1).getDayOfMonth()==1)
            previous=start.minusMonths(1);
        else previous=start.minusDays(periodDays);
        long current=repository.countActivePostsBetween(start,end), before=repository.countActivePostsBetween(previous,start);
        var recent=repository.findAllByOrderByNgayDangDesc(PageRequest.of(0,4)).getContent().stream().map(this::toDto).toList();
        return new PostDashboard(repository.countActivePosts(),current,before,before==0?(current==0?0:100):Math.round((current-before)*1000.0/before)/10.0,recent);
    }
    @Transactional(readOnly=true)
    public List<MonthlyPostCount> bieuDoTheoThang(int months){
        int span=Math.min(Math.max(months,1),36); LocalDateTime now=LocalDateTime.now();
        LocalDateTime first=now.toLocalDate().withDayOfMonth(1).atStartOfDay().minusMonths(span-1L);
        Map<String,Long> counts=new HashMap<>();
        for(Object[] row:repository.countPostsByMonth(first,now.plusNanos(1))){String key=String.format("%04d-%02d",((Number)row[0]).intValue(),((Number)row[1]).intValue());counts.put(key,((Number)row[2]).longValue());}
        List<MonthlyPostCount> result=new ArrayList<>(); for(int i=0;i<span;i++){var d=first.plusMonths(i);String key=String.format("%04d-%02d",d.getYear(),d.getMonthValue());result.add(new MonthlyPostCount(key,counts.getOrDefault(key,0L)));}return result;
    }
    @Transactional(readOnly=true)
    public CategoryChart bieuDoDanhMuc(){
        var categories=repository.countApprovedPostsByMainCategory().stream()
                .map(row->new CategoryCount(((Number)row[0]).intValue(),(String)row[1],((Number)row[2]).longValue()))
                .toList();
        return new CategoryChart(categories,repository.countActivePosts());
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
        // Chỉ lấy tin đang được đẩy (đã bấm "Đẩy tin" hoặc có gói ưu tiên), tin đẩy gần nhất đứng đầu.
        Specification<BaiDang> dangDay = (root, query, cb) -> cb.isNotNull(root.get("uuTien"));
        return repository.findAll(BaiDangSpecs.congKhai().and(dangDay), PageRequest.of(0, limit,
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

    BaiDangResponse toDto(BaiDang post) {
        return new BaiDangResponse(post.getId(), post.getTieuDe(), post.getNoiDung(), post.getSanPham().getTenSanPham(),
                post.getSanPham().getGiaTien(), post.getDiaChi(), post.getDiaChiChiTiet(), post.getNgayDang(),
                post.getTrangThai().getMa(), post.getNguoiDang().getId(),
                post.getNguoiDang().getHoTen(), post.getDanhMuc().getTenDanhMuc(), post.getThanhPho().getTenThanhPho(), post.danhSachAnh(),
                post.getMaTin(), post.getPhuongXa() == null ? null : post.getPhuongXa().getTenPhuongXa(),
                post.getLuotXem(), post.isCoThuongLuong(), post.getUuTien() != null);
    }
}
