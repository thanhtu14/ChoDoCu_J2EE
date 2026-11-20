package com.company.chodocu.entity;

import com.company.chodocu.enums.TrangThaiThanhToan;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "thanhToan")
@AttributeOverride(name = "id", column = @Column(name = "idThanhToan"))
public class ThanhToan extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idMuaDichVu", nullable = false)
    private MuaDichVu muaDichVu;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idPhuongThucTT", nullable = false)
    private PhuongThucThanhToan phuongThucThanhToan;

    /** Mã giao dịch nội bộ gửi sang cổng thanh toán (UNIQUE khi khác NULL). */
    @Column(name = "maGiaoDichNgoai", length = 100, unique = true)
    private String maGiaoDichNgoai;

    /** Mã giao dịch do cổng thanh toán trả về. */
    @Column(name = "maGiaoDichCongTT", length = 100)
    private String maGiaoDichCongTT;

    /** Mã phản hồi của cổng thanh toán (ví dụ "00" = thành công). */
    @Column(name = "maPhanHoiCongTT", length = 50)
    private String maPhanHoiCongTT;

    @Column(name = "tongTien", nullable = false, precision = 18, scale = 2)
    private BigDecimal tongTien;

    @Convert(converter = TrangThaiThanhToan.DbConverter.class)
    @Column(name = "trangThai", nullable = false, length = 50)
    private TrangThaiThanhToan trangThai = TrangThaiThanhToan.CHO_XU_LY;

    @Column(name = "ngayTao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Column(name = "ngayHetHanThanhToan")
    private LocalDateTime ngayHetHanThanhToan;

    @Column(name = "ngayThanhToan")
    private LocalDateTime ngayThanhToan;
}
