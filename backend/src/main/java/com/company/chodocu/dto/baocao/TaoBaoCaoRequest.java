package com.company.chodocu.dto.baocao;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record TaoBaoCaoRequest(@Positive Integer idBaiDang, @NotBlank @Size(max = 1000) String noiDung) { }
