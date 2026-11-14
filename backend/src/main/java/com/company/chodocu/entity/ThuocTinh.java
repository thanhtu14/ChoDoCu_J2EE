package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Bảng thuocTinhSanPham: định nghĩa thuộc tính theo danh mục (idDanhMuc NULL = dùng chung). */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "thuocTinhSanPham")
@AttributeOverride(name = "id", column = @Column(name = "idThuocTinh"))
public class ThuocTinh extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idDanhMuc")
    private DanhMuc danhMuc;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idThuocTinhCha")
    private ThuocTinh thuocTinhCha;

    @Column(name = "tenThuocTinh", nullable = false, length = 255)
    private String tenThuocTinh;

    /** Text / Number / Select / Boolean. */
    @Column(name = "kieuDuLieu", nullable = false, length = 20)
    private String kieuDuLieu = "Text";

    /** Mảng JSON các giá trị lựa chọn, ví dụ ["Mới","Đã sử dụng"]. */
    @Column(name = "danhSachGiaTriLuaChon", nullable = false)
    private String danhSachGiaTriLuaChon = "[]";

    @Column(name = "batBuoc", nullable = false)
    private boolean batBuoc;

    @Column(name = "thuTu", nullable = false)
    private int thuTu;

    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "HoatDong";

    @Column(name = "ngayTao", nullable = false, updatable = false)
    private LocalDateTime ngayTao;

    @OneToMany(mappedBy = "thuocTinh")
    private List<SanPhamThuocTinh> sanPhamThuocTinhs = new ArrayList<>();

    @PrePersist
    void truocKhiLuu() {
        if (ngayTao == null) ngayTao = LocalDateTime.now();
    }
}
