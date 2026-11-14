package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "danhMuc")
@AttributeOverride(name = "id", column = @Column(name = "idDanhMuc"))
public class DanhMuc extends BaseEntity {

    // Mỗi danh mục con có tối đa một danh mục cha
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idDanhMucCha")
    private DanhMuc danhMucCha;

    @OneToMany(mappedBy = "danhMucCha", fetch = FetchType.LAZY)
    private List<DanhMuc> danhMucCon = new ArrayList<>();

    @Column(name = "tenDanhMuc", nullable = false, length = 255)
    private String tenDanhMuc;

    @Column(name = "anhDanhMuc", length = 255)
    private String anhDanhMuc;

    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "HoatDong";

    @Column(name = "ngayTao", nullable = false, updatable = false)
    private LocalDateTime ngayTao;

    @OneToMany(mappedBy = "danhMuc", fetch = FetchType.LAZY)
    private List<DongSanPham> dongSanPhams = new ArrayList<>();

    @OneToMany(mappedBy = "danhMuc", fetch = FetchType.LAZY)
    private List<SanPham> sanPhams = new ArrayList<>();

    @OneToMany(mappedBy = "danhMuc", fetch = FetchType.LAZY)
    private List<ThuocTinh> thuocTinhs = new ArrayList<>();

    @PrePersist
    void truocKhiLuu() {
        if (ngayTao == null) ngayTao = LocalDateTime.now();
    }
}
