package com.company.chodocu.service;

import com.company.chodocu.entity.VaiTro;
import com.company.chodocu.repository.VaiTroRepository;
import com.company.chodocu.security.AppPermissions;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@Service
public class PhanQuyenService {
    private final VaiTroRepository roles;

    public PhanQuyenService(VaiTroRepository roles) { this.roles = roles; }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach() {
        return roles.findAll().stream()
                .sorted(Comparator.comparing(VaiTro::getId))
                .map(r -> Map.<String, Object>of("maVaiTro", r.getMaVaiTro(), "tenVaiTro", r.getTenVaiTro(),
                        "maChucNangs", r.getMaChucNangs()))
                .toList();
    }

    public List<Map<String, String>> danhSachChucNang() {
        return AppPermissions.TEN_CHUC_NANG.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> Map.of("maChucNang", e.getKey(), "tenChucNang", e.getValue()))
                .toList();
    }

    @Transactional
    public void capNhat(String maVaiTro, Set<String> codes) {
        VaiTro role = roles.findByMaVaiTro(maVaiTro)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy vai trò."));
        if (!AppPermissions.ALL.containsAll(codes))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Có mã chức năng không hợp lệ.");
        role.datChucNangs(codes);
        roles.save(role);
    }
}
