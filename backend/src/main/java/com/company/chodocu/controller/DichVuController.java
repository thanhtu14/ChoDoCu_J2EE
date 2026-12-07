package com.company.chodocu.controller;

import com.company.chodocu.dto.dichvu.DichVuRequest;
import com.company.chodocu.dto.dichvu.DichVuResponse;
import com.company.chodocu.dto.dichvu.ThongKeDoanhThuResponse;
import com.company.chodocu.security.AppPermissions;
import com.company.chodocu.service.DichVuService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.time.YearMonth;

@RestController
@RequestMapping("/api/dich-vu")
public class DichVuController {
    private final DichVuService service;

    public DichVuController(DichVuService service) { this.service = service; }

    @GetMapping
    public List<DichVuResponse> danhSach() {
        return service.danhSachHoatDong();
    }

    @GetMapping("/quan-tri")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public List<DichVuResponse> danhSachQuanTri() {
        return service.danhSachQuanTri();
    }

    @GetMapping("/quan-tri/thong-ke/luot-mua")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public long tongLuotMuaQuanTri() {
        return service.tongLuotMuaQuanTri();
    }

    @GetMapping("/quan-tri/thong-ke/goi-ua-chuong")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public Map<String, Object> goiUaChuongQuanTri() {
        return service.goiUaChuongQuanTri();
    }

    // KPI tổng doanh thu gói theo năm, kèm số liệu năm trước và phần trăm tăng/giảm; dùng ở thẻ đầu trang Admin Gói dịch vụ.
    @GetMapping("/quan-tri/thong-ke/doanh-thu/tong")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public ThongKeDoanhThuResponse.SoSanhDoanhThu doanhThuNam(@RequestParam int nam) {
        return service.doanhThuNam(nam);
    }

    // KPI doanh thu gói của tháng được chọn và cùng tháng năm trước; dùng ở thẻ doanh thu tháng.
    @GetMapping("/quan-tri/thong-ke/doanh-thu/theo-thang")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public ThongKeDoanhThuResponse.SoSanhDoanhThu doanhThuThang(@RequestParam String thang) {
        return service.doanhThuThang(YearMonth.parse(thang));
    }

    // KPI giá trị trung bình mỗi lần mua gói của tháng được chọn và cùng tháng năm trước; dùng ở thẻ giá trị đơn trung bình.
    @GetMapping("/quan-tri/thong-ke/doanh-thu/gia-tri-trung-binh")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public ThongKeDoanhThuResponse.SoSanhGiaTriDon giaTriDonTrungBinh(@RequestParam String thang) {
        return service.giaTriDonTrungBinh(YearMonth.parse(thang));
    }

    // Đếm người dùng duy nhất từng mua gói thành công và tỷ lệ trên tổng người dùng hệ thống; dùng ở thẻ người dùng đăng kí gói.
    @GetMapping("/quan-tri/thong-ke/doanh-thu/nguoi-dung")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public ThongKeDoanhThuResponse.NguoiDungDangKy nguoiDungDangKyGoi() {
        return service.nguoiDungDangKyGoi();
    }

    // Bảng doanh thu từng tháng trong năm, có thể lọc theo gói; dùng ở bảng lịch sử doanh thu gói.
    @GetMapping("/quan-tri/thong-ke/doanh-thu/bang")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public ThongKeDoanhThuResponse.BangDoanhThu bangDoanhThu(@RequestParam int nam,
            @RequestParam(required = false) Integer idDichVu) {
        return service.bangDoanhThu(nam, idDichVu);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public DichVuResponse tao(@Valid @RequestBody DichVuRequest request) {
        return service.tao(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public DichVuResponse capNhat(@PathVariable Integer id, @Valid @RequestBody DichVuRequest request) {
        return service.capNhat(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public void ngungBan(@PathVariable Integer id) {
        service.ngungBan(id);
    }
}
