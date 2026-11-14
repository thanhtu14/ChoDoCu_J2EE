package com.company.chodocu.enums;

public enum TrangThaiMuaDichVu implements CoMa {
    CHO_THANH_TOAN("ChoThanhToan"),
    HOAT_DONG("HoatDong"),
    HET_HAN("HetHan");

    private final String ma;

    TrangThaiMuaDichVu(String ma) {
        this.ma = ma;
    }

    @Override
    public String getMa() {
        return ma;
    }

    public static class DbConverter extends MaEnumConverter<TrangThaiMuaDichVu> {
        public DbConverter() {
            super(TrangThaiMuaDichVu.class);
        }
    }
}
