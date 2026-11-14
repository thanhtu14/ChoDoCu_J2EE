package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "sanPham")
@AttributeOverride(name = "id", column = @Column(name = "idSanPham"))
public class SanPham extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idDanhMuc", nullable = false)
    private DanhMuc danhMuc;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idHang")
    private Hang hang;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idDongSanPham")
    private DongSanPham dongSanPham;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idDongCuThe")
    private DongCuThe dongCuThe;

    @Column(name = "tenSanPham", nullable = false, length = 255)
    private String tenSanPham = "";

    @Column(name = "giaTien", nullable = false, precision = 18, scale = 2)
    private BigDecimal giaTien = BigDecimal.ZERO;

    @Column(name = "moTa", nullable = false)
    private String moTa = "";

    @OneToOne(mappedBy = "sanPham", fetch = FetchType.LAZY)
    private BaiDang baiDang;

    @OneToMany(mappedBy = "sanPham", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SanPhamThuocTinh> thuocTinhs = new ArrayList<>();
}
