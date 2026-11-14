package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "dongSanPham")
@AttributeOverride(name = "id", column = @Column(name = "idDongSanPham"))
public class DongSanPham extends BaseEntity {
    @Column(name = "tenDongSanPham", length = 255)
    private String tenDongSanPham;

    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "HoatDong";

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idHang", nullable = false)
    private Hang idHang;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idDanhMuc", nullable = false)
    private DanhMuc danhMuc;

    @OneToMany(mappedBy = "dongSanPham")
    private List<DongCuThe> dongCuThes = new ArrayList<>();

    @OneToMany(mappedBy = "dongSanPham")
    private List<SanPham> sanPhams = new ArrayList<>();
}
