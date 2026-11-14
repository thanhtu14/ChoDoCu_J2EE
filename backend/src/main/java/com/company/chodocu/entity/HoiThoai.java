package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Hội thoại giữa 2 người; quy ước idNguoiDung1 < idNguoiDung2 (cặp này là UNIQUE). */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "hoiThoai")
@AttributeOverride(name = "id", column = @Column(name = "idHoiThoai"))
public class HoiThoai extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung1", nullable = false)
    private NguoiDung idNguoiDung1;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung2", nullable = false)
    private NguoiDung idNguoiDung2;

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Column(name = "tinNhanCuoi")
    private LocalDateTime tinNhanCuoi;

    @OneToMany(mappedBy = "hoiThoai")
    private List<TinNhan> tinNhans = new ArrayList<>();
}
