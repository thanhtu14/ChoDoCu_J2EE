package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Bảng quyenVaiTro: mỗi dòng có claimType = "permission" là một chức năng của vai trò. */
@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "quyenVaiTro")
public class VaiTroQuyen {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "roleId", nullable = false)
    private VaiTro vaiTro;

    @Column(name = "claimType")
    private String claimType;

    @Column(name = "claimValue")
    private String claimValue;
}
