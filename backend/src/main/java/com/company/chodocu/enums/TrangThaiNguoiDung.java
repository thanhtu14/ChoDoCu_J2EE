package com.company.chodocu.enums;

public enum TrangThaiNguoiDung implements CoMa {
    HOAT_DONG("HoatDong"),
    KHOA("Khoa");

    private final String ma;

    TrangThaiNguoiDung(String ma) {
        this.ma = ma;
    }

    @Override
    public String getMa() {
        return ma;
    }

    public static class DbConverter extends MaEnumConverter<TrangThaiNguoiDung> {
        public DbConverter() {
            super(TrangThaiNguoiDung.class);
        }
    }
}
