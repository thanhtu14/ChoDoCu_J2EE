package com.company.chodocu.security;

import java.util.Map;

/** Mã vai trò lưu ở cột vaiTro.name. */
public final class AppRoles {
    public static final String ADMIN = "Admin";
    public static final String MODERATOR = "Moderator";
    public static final String USER = "User";

    private static final Map<String, String> TEN = Map.of(
            ADMIN, "Quản trị viên",
            MODERATOR, "Điều hành viên",
            USER, "Người dùng");

    public static String tenHienThi(String maVaiTro) {
        return maVaiTro == null ? "" : TEN.getOrDefault(maVaiTro, maVaiTro);
    }

    private AppRoles() {}
}
