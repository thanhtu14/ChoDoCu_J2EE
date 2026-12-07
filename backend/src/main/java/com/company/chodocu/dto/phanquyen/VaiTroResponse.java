package com.company.chodocu.dto.phanquyen;

import java.util.List;

public record VaiTroResponse(Integer id, String maVaiTro, String ten, List<String> quyen, long soNguoiDung, boolean laHeThong) {}
