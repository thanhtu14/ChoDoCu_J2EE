package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;

/** Bảng dangNhapNgoai: liên kết tài khoản với nhà cung cấp ngoài (Google: providerKey = Google subject). */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "dangNhapNgoai")
@IdClass(DangNhapNgoai.Khoa.class)
public class DangNhapNgoai {
    public static final String GOOGLE = "Google";

    @Id
    @Column(name = "loginProvider", length = 450)
    private String loginProvider;

    @Id
    @Column(name = "providerKey", length = 450)
    private String providerKey;

    @Column(name = "providerDisplayName")
    private String providerDisplayName;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "userId", nullable = false)
    private NguoiDung nguoiDung;

    @Getter @Setter @NoArgsConstructor @EqualsAndHashCode
    public static class Khoa implements Serializable {
        private String loginProvider;
        private String providerKey;
    }
}
