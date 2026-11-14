package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "thongBao")
@AttributeOverride(name = "id", column = @Column(name = "idThongBao"))
public class ThongBao extends BaseEntity {
    public static final int DO_DAI_NOI_DUNG = 1000;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung", nullable = false)
    private NguoiDung idNguoiDung;

    @Column(name = "tieuDe", nullable = false, length = 255)
    private String tieuDe;

    @Column(name = "noiDung", length = DO_DAI_NOI_DUNG)
    private String noiDung;

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    /** ChuaDoc / DaDoc. */
    @Column(name = "trangThai", nullable = false, length = 50)
    private String trangThai = "ChuaDoc";

    /** Gán nội dung, tự cắt bớt cho vừa cột nvarchar(1000). */
    public void setNoiDung(String value) {
        this.noiDung = value == null || value.length() <= DO_DAI_NOI_DUNG ? value
                : value.substring(0, DO_DAI_NOI_DUNG - 1) + "…";
    }
}
