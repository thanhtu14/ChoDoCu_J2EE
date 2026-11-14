package com.company.chodocu.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "thanhPho")
@AttributeOverride(name = "id", column = @Column(name = "idThanhPho"))
public class ThanhPho extends BaseEntity {

    @Column(name = "tenThanhPho", nullable = false, length = 255, unique = true)
    private String tenThanhPho = "";

    @OneToMany(mappedBy = "thanhPho")
    private List<PhuongXa> phuongXa = new ArrayList<>();
}
