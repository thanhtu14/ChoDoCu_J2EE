package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.time.Instant;

/**
 * Mã xác thực (OTP đổi số điện thoại, token đặt lại mật khẩu) lưu ở bảng maXacThuc.
 * Khóa (userId, loginProvider = "ChoDoCu", name = loại mã): mỗi người dùng có tối đa 1 mã cho mỗi loại.
 * Cột value: v1|maHash|soLanSai|ngayTao(epoch ms)|ngayHetHan(epoch ms)|duLieu
 */
@Getter @NoArgsConstructor
@Entity @Table(name = "maXacThuc")
@IdClass(MaXacThuc.Khoa.class)
public class MaXacThuc {
    public static final String NHA_CUNG_CAP = "ChoDoCu";
    private static final String PHIEN_BAN = "v1";

    @Id
    @Column(name = "userId")
    private Integer idNguoiDung;

    @Id
    @Column(name = "loginProvider", length = 450)
    private String nhaCungCap = NHA_CUNG_CAP;

    @Id
    @Column(name = "name", length = 450)
    private String loai;

    @Column(name = "value")
    private String giaTri;

    public static MaXacThuc moi(Integer idNguoiDung, String loai) {
        MaXacThuc token = new MaXacThuc();
        token.idNguoiDung = idNguoiDung;
        token.loai = loai;
        return token;
    }

    /** Ghi mã mới (số lần nhập sai về 0). */
    public void capNhat(String maHash, String duLieu, Instant ngayTao, Instant ngayHetHan) {
        ghi(maHash, 0, ngayTao, ngayHetHan, duLieu);
    }

    public void tangSoLanSai() {
        ghi(getMaHash(), getSoLanSai() + 1, getNgayTao(), getNgayHetHan(), getDuLieu());
    }

    public String getMaHash() {
        String v = phan(1);
        return v == null ? "" : v;
    }

    public int getSoLanSai() {
        String v = phan(2);
        return v == null ? 0 : Integer.parseInt(v);
    }

    public Instant getNgayTao() {
        return thoiDiem(phan(3));
    }

    /** Giá trị hỏng/không đọc được được coi là đã hết hạn. */
    public Instant getNgayHetHan() {
        return thoiDiem(phan(4));
    }

    public String getDuLieu() {
        String v = phan(5);
        return v == null || v.isEmpty() ? null : v;
    }

    private void ghi(String maHash, int soLanSai, Instant ngayTao, Instant ngayHetHan, String duLieu) {
        giaTri = String.join("|", PHIEN_BAN, maHash == null ? "" : maHash, String.valueOf(soLanSai),
                String.valueOf(ngayTao.toEpochMilli()), String.valueOf(ngayHetHan.toEpochMilli()),
                duLieu == null ? "" : duLieu);
    }

    private String phan(int index) {
        if (giaTri == null) return null;
        String[] parts = giaTri.split("\\|", 6);
        if (parts.length != 6 || !PHIEN_BAN.equals(parts[0])) return null;
        return parts[index];
    }

    private static Instant thoiDiem(String epochMillis) {
        try {
            return epochMillis == null ? Instant.EPOCH : Instant.ofEpochMilli(Long.parseLong(epochMillis));
        } catch (NumberFormatException ex) {
            return Instant.EPOCH;
        }
    }

    @Getter @Setter @NoArgsConstructor @EqualsAndHashCode
    public static class Khoa implements Serializable {
        private Integer idNguoiDung;
        private String nhaCungCap;
        private String loai;
    }
}
