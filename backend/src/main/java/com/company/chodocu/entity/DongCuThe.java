package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "dongCuThe")
@AttributeOverride(name = "id", column = @Column(name = "idDongCuThe"))
public class DongCuThe extends BaseEntity {

    @Column(name = "tenDongCuThe", length = 255)
    private String tenDongCuThe;

    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "HoatDong";

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idDongSanPham", nullable = false)
    private DongSanPham dongSanPham;

    @OneToMany(mappedBy = "dongCuThe")
    private List<SanPham> sanPhams = new ArrayList<>();
}
