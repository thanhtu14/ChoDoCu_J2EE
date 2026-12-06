package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "baoCao")
@AttributeOverride(name = "id", column = @Column(name = "idBaoCao"))
public class BaoCao extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung", nullable = false)
    private NguoiDung nguoiDung;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idBaiDang", nullable = false)
    private BaiDang baiDang;

    @Column(name = "noiDung", length = 1000)
    private String noiDung;

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    /** ChoXuLy / DaXuLy. Các trạng thái lịch sử khác được chuẩn hóa khi trả dữ liệu. */
    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "ChoXuLy";
}
