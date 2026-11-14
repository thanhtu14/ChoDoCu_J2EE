package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Cặp (idNguoiDung, idBaiDang) là UNIQUE. */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "yeuThich")
@AttributeOverride(name = "id", column = @Column(name = "idYeuThich"))
public class YeuThich extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung", nullable = false)
    private NguoiDung idNguoiDung;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idBaiDang", nullable = false)
    private BaiDang idBaiDang;

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();
}
