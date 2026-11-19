package com.company.chodocu.dto.tinnhan;

import java.time.LocalDateTime;

public record TinNhanResponse(Integer id, Integer idHoiThoai, Integer idNguoiGui, String noiDung, boolean daDoc,
                              LocalDateTime ngayTao) { }
