package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "dichVu")
@AttributeOverride(name = "id", column = @Column(name = "idDichVu"))
public class DichVu extends BaseEntity {

    @Column(name = "tenDichVu", nullable = false, length = 255)
    private String tenDichVu = "";

    @Column(name = "gia", nullable = false, precision = 18, scale = 2)
    private BigDecimal gia = BigDecimal.ZERO;

    /** Số ngày hiệu lực. */
    @Column(name = "thoiGianDichVu", nullable = false)
    private int thoiGianDichVu;

    @Column(name = "luotDay", nullable = false)
    private int luotDay;

    @Column(name = "luotDang", nullable = false)
    private int luotDang;

    @Column(name = "ngayTao", nullable = false, updatable = false)
    private LocalDateTime ngayTao;

    /** HoatDong / NgungHoatDong. */
    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "HoatDong";

    @PrePersist
    void truocKhiLuu() {
        if (ngayTao == null) ngayTao = LocalDateTime.now();
    }
}
