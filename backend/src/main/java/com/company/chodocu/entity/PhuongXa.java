package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "phuongXa")
@AttributeOverride(name = "id", column = @Column(name = "idPhuongXa"))
public class PhuongXa extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "idThanhPho", nullable = false)
    private ThanhPho thanhPho;

    @Column(name = "tenPhuongXa", nullable = false, length = 255)
    private String tenPhuongXa = "";
}
