package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "phuongThucThanhToan")
@AttributeOverride(name = "id", column = @Column(name = "idPhuongThucTT"))
public class PhuongThucThanhToan extends BaseEntity {

    @Column(name = "tenPhuongThuc", nullable = false, length = 100)
    private String tenPhuongThuc;

    @Column(name = "moTa", length = 500)
    private String moTa;

    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "HoatDong";

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    @OneToMany(mappedBy = "phuongThucThanhToan")
    private List<ThanhToan> thanhToans = new ArrayList<>();
}
