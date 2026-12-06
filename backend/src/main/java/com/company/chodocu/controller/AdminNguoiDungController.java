package com.company.chodocu.controller;

import com.company.chodocu.dto.account.AdminNguoiDungListItemResponse;
import com.company.chodocu.dto.account.TaoNhanVienRequest;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.service.AdminNguoiDungService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Các API đọc dữ liệu cho trang Admin → Người dùng. */
@RestController
@RequestMapping("/api/quan-tri/nguoi-dung")
@PreAuthorize("hasAuthority('" + com.company.chodocu.security.AppPermissions.NGUOI_DUNG_XEM + "')")
public class AdminNguoiDungController {
    private final NguoiDungRepository users;
    private final AdminNguoiDungService adminNguoiDungService;

    public AdminNguoiDungController(NguoiDungRepository users, AdminNguoiDungService adminNguoiDungService) {
        this.users = users;
        this.adminNguoiDungService = adminNguoiDungService;
    }

    /** Thẻ KPI 1: trả tổng số tài khoản trong hệ thống; frontend gọi bằng GET /api/quan-tri/nguoi-dung/thong-ke/tong. */
    @GetMapping("/thong-ke/tong")
    public long tongNguoiDung() {
        return users.count();
    }

    /** Thẻ KPI 2: trả số tài khoản đang hoạt động; frontend gọi bằng GET /api/quan-tri/nguoi-dung/thong-ke/hoat-dong. */
    @GetMapping("/thong-ke/hoat-dong")
    public long nguoiDungHoatDong() {
        return users.countActiveUsers();
    }

    /** Thẻ KPI 3: trả số tài khoản đang tạm khóa; frontend gọi bằng GET /api/quan-tri/nguoi-dung/thong-ke/tam-khoa. */
    @GetMapping("/thong-ke/tam-khoa")
    public long nguoiDungTamKhoa() {
        return users.countLockedUsers();
    }

    /** Thẻ KPI 4: đếm tài khoản tạo từ đầu tháng hiện tại đến thời điểm gọi; frontend gọi bằng GET /api/quan-tri/nguoi-dung/thong-ke/dang-ky-moi-trong-thang. */
    @GetMapping("/thong-ke/dang-ky-moi-trong-thang")
    public long dangKyMoiTrongThang() {
        LocalDate firstDay = LocalDate.now().withDayOfMonth(1);
        LocalDate firstDayNextMonth = firstDay.plusMonths(1);
        return users.countRegistrationsBetween(firstDay.atStartOfDay(), firstDayNextMonth.atStartOfDay());
    }

    /** Bảng Người dùng: trả toàn bộ danh sách theo thời gian tạo giảm dần; frontend gọi GET /api/quan-tri/nguoi-dung rồi tự tìm kiếm, lọc và phân trang, không gửi truy vấn lọc/phân trang xuống DB. */
    @GetMapping
    public List<AdminNguoiDungListItemResponse> danhSachNguoiDung() {
        return users.findAllByOrderByNgayTaoDesc().stream().map(this::toResponse).toList();
    }

    @PostMapping("/nhan-vien")
    @PreAuthorize("hasRole('Admin')")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminNguoiDungListItemResponse taoNhanVien(@jakarta.validation.Valid @RequestBody TaoNhanVienRequest request) {
        return toResponse(adminNguoiDungService.taoNhanVien(request));
    }

    /** Nút “Sửa trạng thái” gọi endpoint này để khóa tài khoản có ID trong URL; không cho Admin khóa chính mình. */
    @PutMapping("/{id}/khoa")
    @PreAuthorize("hasAuthority('" + com.company.chodocu.security.AppPermissions.NGUOI_DUNG_XEM + "') and hasAuthority('" + com.company.chodocu.security.AppPermissions.NGUOI_DUNG_KHOA + "')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void khoaNguoiDung(@PathVariable Integer id, @AuthenticationPrincipal String subject) {
        adminNguoiDungService.capNhatTrangThai(id, subject, false);
    }

    /** Nút “Sửa trạng thái” gọi endpoint này để mở khóa tài khoản có ID trong URL; không cho Admin thay đổi trạng thái chính mình. */
    @PutMapping("/{id}/mo-khoa")
    @PreAuthorize("hasAuthority('" + com.company.chodocu.security.AppPermissions.NGUOI_DUNG_XEM + "') and hasAuthority('" + com.company.chodocu.security.AppPermissions.NGUOI_DUNG_KHOA + "')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void moKhoaNguoiDung(@PathVariable Integer id, @AuthenticationPrincipal String subject) {
        adminNguoiDungService.capNhatTrangThai(id, subject, true);
    }

    private AdminNguoiDungListItemResponse toResponse(NguoiDung user) {
        String phone = user.coSoDienThoai() ? user.getSoDienThoai() : null;
        return new AdminNguoiDungListItemResponse(
                user.getId(), user.getHoTen(), user.getEmail(), phone,
                user.getVaiTros().stream().map(role -> role.getMaVaiTro()).sorted().toList(),
                user.getLuotDang(), user.getNgayTao(), user.getTrangThai().getMa(), null);
    }
}
