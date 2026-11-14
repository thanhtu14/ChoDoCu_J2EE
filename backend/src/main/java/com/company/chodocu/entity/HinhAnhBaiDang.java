package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;

/** Bảng hinhAnhBaiDang: ảnh/video của bài đăng, khóa chính (idBaiDang, thuTu). */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "hinhAnhBaiDang")
@IdClass(HinhAnhBaiDang.Khoa.class)
public class HinhAnhBaiDang {
    @Id
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idBaiDang", nullable = false)
    private BaiDang baiDang;

    @Id
    @Column(name = "thuTu", nullable = false)
    private int thuTu;

    @Column(name = "duongDan", nullable = false, length = 500)
    private String duongDan;

    @Column(name = "laVideo", nullable = false)
    private boolean laVideo;

    @Column(name = "laAnhBia", nullable = false)
    private boolean laAnhBia;

    @Getter @Setter @NoArgsConstructor @EqualsAndHashCode
    public static class Khoa implements Serializable {
        private Integer baiDang;
        private int thuTu;
    }
}
