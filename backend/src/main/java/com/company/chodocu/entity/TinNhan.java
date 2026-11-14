package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "tinNhan")
@AttributeOverride(name = "id", column = @Column(name = "idTinNhan"))
public class TinNhan extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idHoiThoai", nullable = false)
    private HoiThoai hoiThoai;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiGui", nullable = false)
    private NguoiDung idNguoiGui;

    @Column(name = "noiDung", nullable = false, length = 2000)
    private String noiDung;

    @Column(name = "daXem", nullable = false)
    private boolean daXem;

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();
}
