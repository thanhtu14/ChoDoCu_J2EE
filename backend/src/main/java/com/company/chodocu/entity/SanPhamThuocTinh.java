package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;

/** Bảng sanPham_thuocTinh: giá trị thuộc tính của sản phẩm, khóa chính (idSanPham, idThuocTinh). */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "sanPham_thuocTinh")
@IdClass(SanPhamThuocTinh.Khoa.class)
public class SanPhamThuocTinh {
    @Id
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idSanPham", nullable = false)
    private SanPham sanPham;

    @Id
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idThuocTinh", nullable = false)
    private ThuocTinh thuocTinh;

    @Column(name = "giaTri", length = 255)
    private String giaTri;

    @Getter @Setter @NoArgsConstructor @EqualsAndHashCode
    public static class Khoa implements Serializable {
        private Integer sanPham;
        private Integer thuocTinh;
    }
}
