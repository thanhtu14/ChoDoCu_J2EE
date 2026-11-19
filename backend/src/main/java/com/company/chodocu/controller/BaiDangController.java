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
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/bai-dang")
public class BaiDangController {
    private final BaiDangService service;

    public BaiDangController(BaiDangService service) { this.service = service; }

    /**
     * Tìm kiếm tin công khai.
     * <ul>
     *   <li>tuKhoa (hoặc q/keyword): không phân biệt hoa thường và dấu; mỗi từ phải khớp ít nhất một trường.</li>
     *   <li>idDanhMuc: gồm cả các danh mục con (chọn "Đồ điện tử" ra cả Điện thoại, Laptop...).</li>
     *   <li>trongNgay: chỉ tin đăng trong N ngày gần đây. coThuongLuong=true: chỉ tin có thể thương lượng.</li>
     *   <li>sapXep: uuTien (mặc định) | phuHop (cần tuKhoa) | moiNhat | cuNhat | giaTang | giaGiam | xemNhieu.</li>
     * </ul>
     * Người dùng đã đăng nhập tìm theo từ khoá (trang 1, có kết quả) sẽ được lưu vào lịch sử tìm kiếm.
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
        Integer userId = principal instanceof String subject && subject.matches("\\d+") ? Integer.valueOf(subject) : null;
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
