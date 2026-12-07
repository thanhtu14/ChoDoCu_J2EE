package com.company.chodocu.controller;

import com.company.chodocu.dto.baidang.BaiDangResponse;
import com.company.chodocu.dto.baidang.TimKiemBaiDangRequest;
import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.service.BaiDangService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import com.company.chodocu.security.AppPermissions;
import org.springframework.security.access.prepost.PreAuthorize;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/bai-dang")
public class BaiDangController {
    public record BulkPostStatusRequest(List<Integer> ids, String trangThaiMoi) {}
    private final BaiDangService service;
    private final com.company.chodocu.service.DangTinService dangTin;

    public BaiDangController(BaiDangService service, com.company.chodocu.service.DangTinService dangTin) {
        this.service = service;
        this.dangTin = dangTin;
    }

    /** Người đăng đẩy tin đã duyệt của mình lên đầu (trừ 1 lượt đẩy). */
    @PutMapping("/{id}/day-tin")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_TAO + "')")
    public void dayTin(@AuthenticationPrincipal String subject, @PathVariable Integer id) {
        dangTin.dayTin(userId(subject), id);
    }

    /** Người dùng đăng tin mới (kèm giá trị thuộc tính sản phẩm theo danh mục); tin ở trạng thái chờ duyệt. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_TAO + "')")
    public BaiDangResponse tao(@AuthenticationPrincipal String subject,
                               @jakarta.validation.Valid @RequestBody com.company.chodocu.dto.baidang.TaoBaiDangRequest request) {
        return dangTin.tao(userId(subject), request);
    }

    /** Dashboard bài đăng: KPI theo khoảng ngày được chọn và danh sách bài mới nhất. */
    @GetMapping("/quan-tri/dashboard")
    @PreAuthorize("hasRole('Admin') or hasRole('Moderator')")
    public Object dashboardQuanTri(@RequestParam(required = false) LocalDate from,
                                   @RequestParam(required = false) LocalDate to) {
        return service.dashboardQuanTri(from, to);
    }

    /** Dữ liệu biểu đồ cột theo tháng: số bài phát sinh trong N tháng gần nhất. */
    @GetMapping("/quan-tri/bieu-do-theo-thang")
    @PreAuthorize("hasRole('Admin') or hasRole('Moderator')")
    public Object bieuDoTheoThang(@RequestParam(defaultValue = "12") int months) { return service.bieuDoTheoThang(months); }

    /** Dữ liệu biểu đồ tròn: phân bố toàn bộ bài đã duyệt theo danh mục chính, gộp bài thuộc danh mục con về danh mục cha. */
    @GetMapping("/quan-tri/bieu-do-danh-muc")
    @PreAuthorize("hasRole('Admin') or hasRole('Moderator')")
    public Object bieuDoDanhMuc() { return service.bieuDoDanhMuc(); }

    /** Danh sách bài đăng quản trị: lọc theo trạng thái, danh mục, tỉnh, từ khóa và phân trang/sắp xếp. */
    @GetMapping("/quan-tri")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public Object danhSachQuanTri(@RequestParam(required=false) String trangThai,
                                  @RequestParam(required=false) Integer idDanhMuc,
                                  @RequestParam(required=false) Integer idThanhPho,
                                  @RequestParam(required=false) String tuKhoa,
                                  @RequestParam(defaultValue="moiNhat") String sapXep,
                                  @RequestParam(defaultValue="1") int page,
                                  @RequestParam(defaultValue="10") int pageSize) {
        return service.danhSachQuanTri(trangThai,idDanhMuc,idThanhPho,tuKhoa,sapXep,page,pageSize);
    }

    /** Thống kê tổng số bài và số lượng theo từng trạng thái cho KPI và tab lọc. */
    @GetMapping("/quan-tri/thong-ke")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public Object thongKeQuanTri() { return service.thongKeQuanTri(); }

    /** Chi tiết đầy đủ bài đăng ở mọi trạng thái để quản trị viên kiểm tra nội dung. */
    @GetMapping("/quan-tri/{id}")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public Object chiTietQuanTri(@PathVariable Integer id) { return service.chiTietQuanTri(id); }

    /** Cập nhật trạng thái tùy chọn của bài đăng quản trị và ghi thay đổi vào DB. */
    @PutMapping("/quan-tri/{id}/trang-thai")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public Object capNhatTrangThaiQuanTri(@PathVariable Integer id, @RequestBody Map<String,String> body) {
        return service.capNhatTrangThaiQuanTri(id, body == null ? null : body.get("trangThai"));
    }

    /** Duyệt hoặc từ chối các bài chờ duyệt đã chọn trong thao tác hàng loạt. */
    @PutMapping("/quan-tri/trang-thai-hang-loat")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public Object capNhatTrangThaiHangLoat(@RequestBody BulkPostStatusRequest request) {
        return service.capNhatTrangThaiHangLoat(request == null ? List.of() : request.ids(),
                request == null ? null : request.trangThaiMoi());
    }

    /** Duyệt một bài đăng đang chờ để bài được phép hiển thị công khai. */
    @PutMapping("/{id}/duyet")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public void duyetQuanTri(@PathVariable Integer id) { service.thaoTacQuanTri(id,"duyet"); }

    /** Từ chối một bài đăng khỏi quy trình duyệt. */
    @PutMapping("/{id}/tu-choi")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public void tuChoiQuanTri(@PathVariable Integer id) { service.thaoTacQuanTri(id,"tu-choi"); }

    /** Ẩn bài đã duyệt khỏi các danh sách công khai, giữ nguyên bản ghi trong DB. */
    @PutMapping("/{id}/an")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public void anQuanTri(@PathVariable Integer id) { service.thaoTacQuanTri(id,"an"); }

    /** Hiện lại bài đã ẩn và đưa bài về trạng thái đã duyệt. */
    @PutMapping("/{id}/hien")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAI_DANG_DUYET + "')")
    public void hienQuanTri(@PathVariable Integer id) { service.thaoTacQuanTri(id,"hien"); }

    /**
     * Tìm kiếm tin công khai.
     * <ul>
     * <li>tuKhoa (hoặc q/keyword): không phân biệt hoa thường và dấu; mỗi từ phải
     * khớp ít nhất một trường.</li>
     * <li>idDanhMuc: gồm cả các danh mục con (chọn "Đồ điện tử" ra cả Điện thoại,
     * Laptop...).</li>
     * <li>trongNgay: chỉ tin đăng trong N ngày gần đây. coThuongLuong=true: chỉ tin
     * có thể thương lượng.</li>
     * <li>sapXep: uuTien (mặc định) | phuHop (cần tuKhoa) | moiNhat | cuNhat |
     * giaTang | giaGiam | xemNhieu.</li>
     * </ul>
     * Người dùng đã đăng nhập tìm theo từ khoá (trang 1, có kết quả) sẽ được lưu
     * vào lịch sử tìm kiếm.
     */
    @GetMapping
    public PagedResponse<BaiDangResponse> timKiem(@AuthenticationPrincipal Object principal,
            @RequestParam(required = false) Integer idDanhMuc,
            @RequestParam(required = false) Integer idThanhPho,
            @RequestParam(required = false) Integer idPhuongXa,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String tuKhoa,
            @RequestParam(required = false) BigDecimal giaTu,
            @RequestParam(required = false) BigDecimal giaDen,
            @RequestParam(required = false) Integer trongNgay,
            @RequestParam(required = false) Boolean coThuongLuong,
            @RequestParam(defaultValue = "uuTien") String sapXep,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize) {
        String term = Stream.of(tuKhoa, q, keyword).filter(t -> t != null && !t.isBlank()).findFirst().orElse(null);
        // Khách chưa đăng nhập vẫn tìm được; chỉ người đăng nhập mới được ghi lịch sử.
        Integer userId = principal instanceof String subject && subject.matches("\\d+") ? Integer.valueOf(subject)
                : null;
        return service.timKiem(userId, new TimKiemBaiDangRequest(idDanhMuc, idThanhPho, idPhuongXa, term,
                giaTu, giaDen, trongNgay, coThuongLuong, sapXep, page, pageSize));
    }

    /** Gợi ý tiêu đề khi đang gõ (tối đa 8), dùng cho ô tìm kiếm. */
    @GetMapping("/goi-y")
    public List<String> goiY(@RequestParam(required = false) String q, @RequestParam(defaultValue = "8") int soLuong) {
        return service.goiY(q, soLuong);
    }

    @GetMapping("/noi-bat")
    public List<BaiDangResponse> noiBat(@RequestParam(defaultValue = "12") int soLuong) {
        return service.noiBat(soLuong);
    }

    @GetMapping("/cua-toi")
    public PagedResponse<BaiDangResponse> cuaToi(@AuthenticationPrincipal String subject,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize) {
        return service.cuaToi(userId(subject), page, pageSize);
    }

    @GetMapping("/{id}")
    public BaiDangResponse chiTiet(@PathVariable Integer id) {
        return service.chiTiet(id);
    }

    private int userId(String value) {
        try {
            return Integer.parseInt(value);
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ.");
        }
    }
}
