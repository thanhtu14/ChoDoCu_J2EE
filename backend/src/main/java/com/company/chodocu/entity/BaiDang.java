package com.company.chodocu.entity;

import com.company.chodocu.enums.TrangThaiBaiDang;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "baiDang")
@AttributeOverride(name = "id", column = @Column(name = "idBaiDang"))
public class BaiDang extends BaseEntity {

    /** Mã tin hiển thị (7 ký tự), sinh từ sequence dbo.maTinSequence. */
    @Column(name = "maTin", nullable = false, length = 7, unique = true)
    private String maTin;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idNguoiDung", nullable = false)
    private NguoiDung nguoiDang;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idSanPham", nullable = false, unique = true)
    private SanPham sanPham;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idDanhMuc", nullable = false)
    private DanhMuc danhMuc;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idThanhPho", nullable = false)
    private ThanhPho thanhPho;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idPhuongXa")
    private PhuongXa phuongXa;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idDichVu")
    private DichVu dichVu;

    @Column(name = "tieuDe", nullable = false, length = 70)
    private String tieuDe;

    @Column(name = "noiDung", nullable = false)
    private String noiDung;

    @Column(name = "moTa", nullable = false, length = 1500)
    private String moTa = "";

    @Column(name = "gia", nullable = false, precision = 18, scale = 2)
    private BigDecimal gia = BigDecimal.ZERO;

    @Column(name = "coThuongLuong", nullable = false)
    private boolean coThuongLuong;

    @Column(name = "giaChotNhanh", nullable = false)
    private boolean giaChotNhanh;

    @Column(name = "quanHuyen", nullable = false, length = 255)
    private String quanHuyen = "";

    @Column(name = "diaChi", nullable = false, length = 255)
    private String diaChi;

    @Column(name = "diaChiChiTiet", nullable = false, length = 255)
    private String diaChiChiTiet;

    @Column(name = "soDienThoaiLienHe", nullable = false, length = 20)
    private String soDienThoaiLienHe;

    @Column(name = "choPhepChat", nullable = false)
    private boolean choPhepChat = true;

    @Column(name = "luotXem", nullable = false)
    private int luotXem;

    @Column(name = "ngayDang", nullable = false)
    private LocalDateTime ngayDang;

    @Column(name = "ngayCapNhat", nullable = false)
    private LocalDateTime ngayCapNhat;

    @Column(name = "ngayDayTin")
    private LocalDateTime ngayDayTin;

    @Column(name = "ngayHetHan")
    private LocalDateTime ngayHetHan;

    @Column(name = "lyDoTuChoi", length = 1000)
    private String lyDoTuChoi;

    @Convert(converter = TrangThaiBaiDang.DbConverter.class)
    @Column(name = "trangThai", nullable = false, length = 50)
    private TrangThaiBaiDang trangThai = TrangThaiBaiDang.CHO_DUYET;

    @Column(name = "uuTien")
    private LocalDateTime uuTien;

    @OneToMany(mappedBy = "idBaiDang")
    private List<YeuThich> yeuThiches = new ArrayList<>();

    @OneToMany(mappedBy = "idBaiDang")
    private List<AnhSanPham> anhSanPhams = new ArrayList<>();

    @OneToMany(mappedBy = "baiDang")
    @OrderBy("thuTu ASC")
    private List<HinhAnhBaiDang> hinhAnhs = new ArrayList<>();

    /** Ảnh (không gồm video) theo thứ tự hiển thị, ảnh bìa đứng đầu; nếu không có thì dùng bảng anhSanPham. */
    public List<String> danhSachAnh() {
        List<String> images = hinhAnhs.stream()
                .filter(h -> !h.isLaVideo())
                .sorted(Comparator.comparing(HinhAnhBaiDang::isLaAnhBia).reversed()
                        .thenComparingInt(HinhAnhBaiDang::getThuTu))
                .map(HinhAnhBaiDang::getDuongDan).toList();
        if (!images.isEmpty()) return images;
        return anhSanPhams.stream().map(AnhSanPham::getUrl).toList();
    }

    public String anhDaiDien() {
        List<String> images = danhSachAnh();
        return images.isEmpty() ? null : images.get(0);
    }

    @PrePersist
    void truocKhiLuu() {
        LocalDateTime now = LocalDateTime.now();
        if (ngayDang == null) ngayDang = now;
        if (ngayCapNhat == null) ngayCapNhat = now;
    }

    @PreUpdate
    void truocKhiCapNhat() {
        ngayCapNhat = LocalDateTime.now();
    }
}
