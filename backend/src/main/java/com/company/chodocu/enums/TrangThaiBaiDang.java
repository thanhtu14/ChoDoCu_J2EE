package com.company.chodocu.enums;

public enum TrangThaiBaiDang implements CoMa {
    CHO_DUYET("ChoDuyet"),
    DA_DUYET("DaDuyet"),
    TU_CHOI("TuChoi"),
    DA_AN("DaAn");

    private final String ma;

    TrangThaiBaiDang(String ma) {
        this.ma = ma;
    }

    @Override
    public String getMa() {
        return ma;
    }

    public static class DbConverter extends MaEnumConverter<TrangThaiBaiDang> {
        public DbConverter() {
            super(TrangThaiBaiDang.class);
        }
    }
}
