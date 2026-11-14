package com.company.chodocu.entity;

import com.company.chodocu.security.AppPermissions;
import com.company.chodocu.security.AppRoles;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.*;
import java.util.stream.Collectors;

/** Bảng vaiTro. Chức năng của vai trò lưu ở quyenVaiTro với claimType = "permission". */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "vaiTro")
public class VaiTro {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    /** Mã vai trò: Admin / Moderator / User. */
    @Column(name = "name", length = 256)
    private String maVaiTro;

    @Column(name = "normalizedName", length = 256)
    private String normalizedName;

    @Column(name = "concurrencyStamp")
    private String concurrencyStamp;

    @OneToMany(mappedBy = "vaiTro", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<VaiTroQuyen> claims = new LinkedHashSet<>();

    public String getTenVaiTro() {
        return AppRoles.tenHienThi(maVaiTro);
    }

    public List<String> getMaChucNangs() {
        return claims.stream()
                .filter(c -> AppPermissions.CLAIM.equals(c.getClaimType()) && c.getClaimValue() != null)
                .map(VaiTroQuyen::getClaimValue).distinct().sorted().toList();
    }

    /** Thay toàn bộ quyền "permission" của vai trò bằng danh sách mới. */
    public void datChucNangs(Collection<String> maChucNangs) {
        Set<String> moi = new LinkedHashSet<>(maChucNangs);
        claims.removeIf(c -> AppPermissions.CLAIM.equals(c.getClaimType()) && !moi.contains(c.getClaimValue()));
        Set<String> hienCo = claims.stream().filter(c -> AppPermissions.CLAIM.equals(c.getClaimType()))
                .map(VaiTroQuyen::getClaimValue).collect(Collectors.toSet());
        moi.stream().filter(code -> !hienCo.contains(code)).forEach(code -> {
            VaiTroQuyen claim = new VaiTroQuyen();
            claim.setVaiTro(this);
            claim.setClaimType(AppPermissions.CLAIM);
            claim.setClaimValue(code);
            claims.add(claim);
        });
    }

    @PrePersist
    @PreUpdate
    void dongBo() {
        if (maVaiTro != null) normalizedName = maVaiTro.toUpperCase(Locale.ROOT);
        concurrencyStamp = UUID.randomUUID().toString();
    }
}
