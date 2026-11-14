package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "banner")
@AttributeOverride(name = "id", column = @Column(name = "idBanner"))
public class Banner extends BaseEntity {
    @Column(name = "hinhAnh", length = 500)
    private String hinhAnh;

    @Column(name = "viTri", length = 100)
    private String viTri;

    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "HoatDong";

    @Column(name = "ngaySua")
    private LocalDateTime ngaySua;
}
