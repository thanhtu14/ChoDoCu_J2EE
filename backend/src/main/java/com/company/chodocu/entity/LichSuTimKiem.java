package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "lichSuTimKiem")
@AttributeOverride(name = "id", column = @Column(name = "idLichSu"))
public class LichSuTimKiem extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung", nullable = false)
    private NguoiDung nguoiDung;

    @Column(name = "tuKhoa", nullable = false, length = 255)
    private String tuKhoa;

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();
}
