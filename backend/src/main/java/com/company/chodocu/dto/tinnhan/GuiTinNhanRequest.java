package com.company.chodocu.dto.tinnhan;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record GuiTinNhanRequest(@Positive Integer idNguoiNhan, @NotBlank @Size(max = 2000) String noiDung) { }
