package com.company.chodocu.enums;

public enum TrangThaiHang implements CoMa {
    HOAT_DONG("HoatDong"),
    NGUNG_HOAT_DONG("NgungHoatDong");

    private final String ma;

    TrangThaiHang(String ma) {
        this.ma = ma;
    }

    @Override
    public String getMa() {
        return ma;
    }

    public static class DbConverter extends MaEnumConverter<TrangThaiHang> {
        public DbConverter() {
            super(TrangThaiHang.class);
        }
    }
}
