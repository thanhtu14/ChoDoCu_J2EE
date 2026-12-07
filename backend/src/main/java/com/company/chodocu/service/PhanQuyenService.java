package com.company.chodocu.service;

import com.company.chodocu.entity.VaiTro;
import com.company.chodocu.repository.VaiTroRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.security.AppRoles;
import com.company.chodocu.security.AppPermissions;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import com.company.chodocu.dto.phanquyen.*;

@Service
public class PhanQuyenService {
    private final VaiTroRepository roles;
    private final NguoiDungRepository users;

    public PhanQuyenService(VaiTroRepository roles, NguoiDungRepository users) { this.roles = roles; this.users = users; }

    @Transactional(readOnly = true)
    public List<VaiTroResponse> danhSach() {
        return roles.findAll().stream()
                .sorted(Comparator.comparing(VaiTro::getId))
                .map(r -> new VaiTroResponse(r.getId(), r.getMaVaiTro(), r.getTenVaiTro(), r.getMaChucNangs(),
                        users.countUsersWithRole(r.getId()), laHeThong(r)))
                .toList();
    }

    public List<QuyenResponse> danhSachChucNang() {
        return AppPermissions.DANH_MUC.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> new QuyenResponse(e.getKey(), nhom(e.getKey()), e.getValue().ten(), e.getValue().moTa()))
                .toList();
    }

    @Transactional
    public VaiTroResponse taoVaiTro(TaoVaiTroRequest request) {
        String name = tenHopLe(request.ten());
        String normalized = normalize(name);
        if (roles.existsByNormalizedName(normalized))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tên vai trò đã được sử dụng.");
        kiemTraQuyen(request.quyen());
        VaiTro role = new VaiTro();
        role.setMaVaiTro(name);
        role.datChucNangs(request.quyen());
        role = roles.save(role);
        return toResponse(role);
    }

    @Transactional
    public VaiTroResponse capNhatVaiTro(Integer id, CapNhatVaiTroRequest request) {
        VaiTro role = roles.findById(id).orElseThrow(() -> notFound("Không tìm thấy vai trò."));
        if (AppRoles.ADMIN.equals(role.getMaVaiTro()) || AppRoles.USER.equals(role.getMaVaiTro()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không thể chỉnh sửa quyền của vai trò Admin hoặc User.");
        if (request.ten() != null) {
            if (laHeThong(role)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không thể đổi tên vai trò hệ thống.");
            String name = tenHopLe(request.ten());
            if (roles.existsByNormalizedNameAndIdNot(normalize(name), id))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Tên vai trò đã được sử dụng.");
            role.setMaVaiTro(name);
        }
        if (request.quyen() != null) {
            kiemTraQuyen(request.quyen());
            role.datChucNangs(request.quyen());
        }
        return toResponse(roles.save(role));
    }

    @Transactional
    public void xoaVaiTro(Integer id) {
        VaiTro role = roles.findById(id).orElseThrow(() -> notFound("Không tìm thấy vai trò."));
        if (laHeThong(role)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không thể xóa vai trò hệ thống.");
        if (users.countUsersWithRole(id) > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Hãy gỡ vai trò khỏi người dùng trước khi xóa.");
        roles.delete(role);
    }

    @Transactional(readOnly = true)
    public PhanQuyenNguoiDungResponse phanQuyenNguoiDung(Integer id) {
        NguoiDung user = users.findWithRolesAndClaimsById(id).orElseThrow(() -> notFound("Không tìm thấy người dùng."));
        return new PhanQuyenNguoiDungResponse(user.getId(), user.getHoTen(), user.getEmail(),
                user.getVaiTros().stream().map(VaiTro::getMaVaiTro).sorted().toList());
    }

    @Transactional
    public PhanQuyenNguoiDungResponse capNhatVaiTroNguoiDung(Integer id, CapNhatVaiTroNguoiDungRequest request) {
        NguoiDung user = users.findWithRolesAndClaimsById(id).orElseThrow(() -> notFound("Không tìm thấy người dùng."));
        if (user.getVaiTros().stream().anyMatch(r -> AppRoles.ADMIN.equals(r.getMaVaiTro())))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không thể thay đổi phân quyền tài khoản Admin.");
        Set<String> names = new LinkedHashSet<>(request.vaiTro());
        names.remove(AppRoles.ADMIN);
        names.remove(AppRoles.USER);
        if (names.isEmpty()) names.add(AppRoles.USER);
        List<VaiTro> assigned = roles.findAll().stream().filter(r -> names.contains(r.getMaVaiTro())).toList();
        Set<String> found = new HashSet<>();
        assigned.forEach(r -> found.add(r.getMaVaiTro()));
        if (!found.containsAll(names)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Có vai trò không hợp lệ.");
        user.getVaiTros().clear();
        user.getVaiTros().addAll(assigned);
        users.save(user);
        return phanQuyenNguoiDung(id);
    }

    @Transactional
    public void capNhat(String maVaiTro, Set<String> codes) {
        VaiTro role = roles.findByMaVaiTro(maVaiTro)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy vai trò."));
        if (AppRoles.ADMIN.equals(role.getMaVaiTro()) || AppRoles.USER.equals(role.getMaVaiTro()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không thể chỉnh sửa quyền của vai trò Admin hoặc User.");
        kiemTraQuyen(codes);
        role.datChucNangs(codes);
        roles.save(role);
    }

    private VaiTroResponse toResponse(VaiTro role) {
        return new VaiTroResponse(role.getId(), role.getMaVaiTro(), role.getTenVaiTro(), role.getMaChucNangs(),
                users.countUsersWithRole(role.getId()), laHeThong(role));
    }

    private static boolean laHeThong(VaiTro role) {
        return Set.of(AppRoles.ADMIN, AppRoles.MODERATOR, AppRoles.USER).contains(role.getMaVaiTro());
    }

    private static String nhom(String code) { return code.substring(0, code.indexOf('.')); }
    private static ResponseStatusException notFound(String message) { return new ResponseStatusException(HttpStatus.NOT_FOUND, message); }

    private static void kiemTraQuyen(Set<String> codes) {
        if (!AppPermissions.ALL.containsAll(codes)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Có mã chức năng không hợp lệ.");
    }

    private static String tenHopLe(String input) {
        if (input == null || input.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập tên vai trò.");
        String name = input.trim().replaceAll("\\s+", " ");
        if (name.length() > 80) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên vai trò tối đa 80 ký tự.");
        return name;
    }

    private static String normalize(String value) {
        return value.toUpperCase(Locale.ROOT);
    }
}
