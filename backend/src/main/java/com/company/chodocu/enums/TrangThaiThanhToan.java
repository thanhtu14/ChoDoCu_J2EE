package com.company.chodocu.enums;

public enum TrangThaiThanhToan implements CoMa {
    CHO_XU_LY("ChoXuLy"),
    THANH_CONG("ThanhCong"),
    THAT_BAI("ThatBai");

    private final String ma;

    TrangThaiThanhToan(String ma) {
        this.ma = ma;
    }

    @Override
    public String getMa() {
        return ma;
    }

    public static class DbConverter extends MaEnumConverter<TrangThaiThanhToan> {
        public DbConverter() {
            super(TrangThaiThanhToan.class);
        }
    }
}
