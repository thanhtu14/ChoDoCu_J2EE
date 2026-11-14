package com.company.chodocu.entity;

import com.company.chodocu.enums.TrangThaiHang;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "hang")
@AttributeOverride(name = "id", column = @Column(name = "idHang"))
public class Hang extends BaseEntity {
    @Column(name = "tenHang", length = 255)
    private String tenHang;

    @Column(name = "logo", length = 500)
    private String logo;

    @Convert(converter = TrangThaiHang.DbConverter.class)
    @Column(name = "trangThai", nullable = false, length = 50)
    private TrangThaiHang trangThai = TrangThaiHang.HOAT_DONG;

    @OneToMany(mappedBy = "idHang")
    private List<DongSanPham> dongSanPhams = new ArrayList<>();

    @OneToMany(mappedBy = "hang")
    private List<SanPham> sanPhams = new ArrayList<>();
}
