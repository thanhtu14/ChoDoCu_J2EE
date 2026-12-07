package com.company.chodocu.service;

import com.company.chodocu.enums.TrangThaiNguoiDung;
import com.company.chodocu.dto.account.TaoNhanVienRequest;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.repository.VaiTroRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.security.AppRoles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminNguoiDungService {
    private final NguoiDungRepository users;
    private final VaiTroRepository roles;
    private final PasswordEncoder passwordEncoder;

    public AdminNguoiDungService(NguoiDungRepository users, VaiTroRepository roles, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.roles = roles;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public NguoiDung taoNhanVien(TaoNhanVienRequest request) {
        String email = request.email().trim().toLowerCase(java.util.Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email đã được sử dụng.");
        String phone = request.soDienThoai() == null ? "" : request.soDienThoai().trim();
        if (!phone.isBlank() && users.existsBySoDienThoai(phone))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Số điện thoại đã được sử dụng.");
        if (request.matKhau().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mật khẩu không được vượt quá 72 byte UTF-8.");
        var role = roles.findByMaVaiTro(request.maVaiTro().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vai trò không hợp lệ."));
        if (AppRoles.USER.equals(role.getMaVaiTro()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không thể tạo tài khoản nhân viên với role User.");

        NguoiDung user = new NguoiDung();
        user.setHoTen(request.hoTen().trim());
        user.setEmail(email);
        user.setSoDienThoai(phone.isBlank() ? NguoiDung.taoSoDienThoaiTam() : phone);
        user.setMatKhauHash(passwordEncoder.encode(request.matKhau()));
        user.setNgaySinh(java.time.LocalDate.of(1900, 1, 1));
        user.setGioiTinh("Khác");
        user.setEmailConfirmed(true);
        user.setTrangThai(TrangThaiNguoiDung.HOAT_DONG);
        user.setNgayTao(java.time.LocalDateTime.now());
        user.getVaiTros().add(role);
        return users.save(user);
    }

    /** Updates the target account while preventing an administrator from changing their own account status. */
    @Transactional
    public void capNhatTrangThai(Integer targetId, String currentAdminSubject, boolean unlock) {
        final Integer currentAdminId;
        try {
            currentAdminId = Integer.valueOf(currentAdminSubject);
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token quản trị không hợp lệ.");
        }

        if (targetId.equals(currentAdminId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không thể thay đổi trạng thái tài khoản Admin đang đăng nhập.");
        }

        var user = users.findById(targetId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng."));
        user.setTrangThai(unlock ? TrangThaiNguoiDung.HOAT_DONG : TrangThaiNguoiDung.KHOA);
        users.save(user);
    }
}
