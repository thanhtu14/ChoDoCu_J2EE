package com.company.chodocu.dto.phanquyen;

import java.util.List;

public record PhanQuyenNguoiDungResponse(Integer id, String hoTen, String email, List<String> vaiTro) {}
