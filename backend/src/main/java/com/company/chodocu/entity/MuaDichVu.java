package com.company.chodocu.entity;

import com.company.chodocu.enums.TrangThaiMuaDichVu;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "muaDichVu")
@AttributeOverride(name = "id", column = @Column(name = "idMuaDichVu"))
public class MuaDichVu extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idDichVu", nullable = false)
    private DichVu dichVu;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung", nullable = false)
    private NguoiDung nguoiDung;

    @Column(name = "ngayMua", nullable = false)
    private LocalDateTime ngayMua = LocalDateTime.now();

    @Column(name = "ngayHetHan")
    private LocalDateTime ngayHetHan;

    @Convert(converter = TrangThaiMuaDichVu.DbConverter.class)
    @Column(name = "trangThai", nullable = false, length = 50)
    private TrangThaiMuaDichVu trangThai = TrangThaiMuaDichVu.CHO_THANH_TOAN;

    @OneToMany(mappedBy = "muaDichVu")
    private List<ThanhToan> thanhToans = new ArrayList<>();
}
