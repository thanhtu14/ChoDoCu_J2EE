package com.company.chodocu.dto.account;

import java.time.LocalDateTime;
import java.util.List;

/** Dữ liệu danh sách người dùng dành cho bảng quản trị. */
public record AdminNguoiDungListItemResponse(
        Integer id,
        String hoTen,
        String email,
        String soDienThoai,
        List<String> roles,
        int luotDang,
        LocalDateTime ngayTao,
        String trangThai,
        LocalDateTime khoaDen) {}
