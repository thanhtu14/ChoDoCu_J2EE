package com.company.chodocu.dto.danhmuc;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaoDanhMucRequest(Integer idDanhMucCha, @NotBlank @Size(max = 255) String tenDanhMuc,
                                @Size(max = 255) String anhDanhMuc) { }
