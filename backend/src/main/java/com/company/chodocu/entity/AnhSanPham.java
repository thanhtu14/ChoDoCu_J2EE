package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "anhSanPham")
@AttributeOverride(name = "id", column = @Column(name = "idAnhSanPham"))
public class AnhSanPham extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idBaiDang", nullable = false)
    private BaiDang idBaiDang;

    @Column(name = "url", nullable = false, length = 500)
    private String url;
}
