package com.company.chodocu.entity;

import com.company.chodocu.enums.TrangThaiNguoiDung;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/** Bảng nguoiDung (khóa chính idNguoiDung). */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "nguoiDung")
@AttributeOverride(name = "id", column = @Column(name = "idNguoiDung"))
public class NguoiDung extends BaseEntity {
    /** soDienThoai là NOT NULL + UNIQUE: tài khoản chưa có số dùng giá trị tạm bắt đầu bằng tiền tố này. */
    public static final String TIEN_TO_SDT_TAM = "~";
    /** Số lượt đăng tin miễn phí tặng cho tài khoản mới. */
    public static final int LUOT_DANG_MIEN_PHI = 5;
    /** Số lượt đẩy tin miễn phí tặng cho tài khoản mới. */
    public static final int LUOT_DAY_MIEN_PHI = 5;

    @Column(name = "anhNguoiDung", length = 255)
    private String anhNguoiDung;

    @Column(name = "tenGianHang")
    private String tenGianHang;

    @Column(name = "diaChiChiTiet")
    private String diaChiChiTiet;

    @Column(name = "gioiThieu")
    private String gioiThieu;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idThanhPho")
    private ThanhPho thanhPho;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "idPhuongXa")
    private PhuongXa phuongXa;

    @Column(name = "hoTen", nullable = false, length = 255)
    private String hoTen = "";

    @Column(name = "soDienThoai", nullable = false, length = 20, unique = true)
    private String soDienThoai = "";

    /** Cột datetime2 trong DB; API dùng LocalDate qua getter/setter bên dưới. */
    @Column(name = "ngaySinh", nullable = false)
    private LocalDateTime ngaySinh;

    @Column(name = "gioiTinh", nullable = false, length = 20)
    private String gioiTinh = "";

    @Column(name = "luotDang", nullable = false)
    private int luotDang;

    @Column(name = "luotDay", nullable = false)
    private int luotDay;

    @Column(name = "ngayTao", nullable = false, updatable = false)
    private LocalDateTime ngayTao;

    @Convert(converter = TrangThaiNguoiDung.DbConverter.class)
    @Column(name = "trangThai", nullable = false, length = 50)
    private TrangThaiNguoiDung trangThai = TrangThaiNguoiDung.HOAT_DONG;

    @Column(name = "userName", length = 255, unique = true)
    private String userName;

    @Column(name = "normalizedUserName", length = 256)
    private String normalizedUserName;

    @Column(name = "email", nullable = false, length = 255, unique = true)
    private String email;

    @Column(name = "normalizedEmail", length = 256)
    private String normalizedEmail;

    @Column(name = "emailConfirmed", nullable = false)
    private boolean emailConfirmed;

    /** Hash BCrypt của mật khẩu (null với tài khoản chỉ đăng nhập Google). */
    @Column(name = "passWord", length = 255)
    private String matKhauHash;

    @Column(name = "securityStamp")
    private String securityStamp;

    @Column(name = "concurrencyStamp")
    private String concurrencyStamp;

    @Column(name = "phoneNumber")
    private String phoneNumber;

    @Column(name = "phoneNumberConfirmed", nullable = false)
    private boolean phoneNumberConfirmed;

    @Column(name = "twoFactorEnabled", nullable = false)
    private boolean twoFactorEnabled;

    @Column(name = "lockoutEnabled", nullable = false)
    private boolean lockoutEnabled = true;

    @Column(name = "accessFailedCount", nullable = false)
    private int accessFailedCount;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "nguoiDung_vaiTro",
            joinColumns = @JoinColumn(name = "userId"),
            inverseJoinColumns = @JoinColumn(name = "roleId"))
    private Set<VaiTro> vaiTros = new LinkedHashSet<>();

    public LocalDate getNgaySinh() {
        return ngaySinh == null ? null : ngaySinh.toLocalDate();
    }

    public void setNgaySinh(LocalDate value) {
        this.ngaySinh = value == null ? null : value.atStartOfDay();
    }

    /** true nếu người dùng đã có số điện thoại thật (không phải giá trị tạm). */
    public boolean coSoDienThoai() {
        return soDienThoai != null && !soDienThoai.isBlank() && !soDienThoai.startsWith(TIEN_TO_SDT_TAM);
    }

    /** Giá trị tạm duy nhất (≤ 20 ký tự) cho tài khoản chưa có số điện thoại, ví dụ đăng nhập Google. */
    public static String taoSoDienThoaiTam() {
        return TIEN_TO_SDT_TAM + UUID.randomUUID().toString().replace("-", "").substring(0, 19);
    }

    @PrePersist
    void truocKhiLuu() {
        if (ngayTao == null) ngayTao = LocalDateTime.now();
        if (securityStamp == null) securityStamp = UUID.randomUUID().toString().toUpperCase(Locale.ROOT);
        dongBoTruongChuanHoa();
    }

    @PreUpdate
    void truocKhiCapNhat() {
        dongBoTruongChuanHoa();
    }

    private void dongBoTruongChuanHoa() {
        if (email != null) {
            email = email.trim().toLowerCase(Locale.ROOT);
            normalizedEmail = email.toUpperCase(Locale.ROOT);
            if (userName == null || userName.isBlank()) userName = email;
        }
        if (userName != null) normalizedUserName = userName.toUpperCase(Locale.ROOT);
        concurrencyStamp = UUID.randomUUID().toString();
    }
}
