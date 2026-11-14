package com.company.chodocu.security;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Danh mục chức năng (permission). Gán cho vai trò qua bảng quyenVaiTro
 * (claimType = {@link #CLAIM}, claimValue = mã chức năng).
 */
public final class AppPermissions {
    public static final String CLAIM = "permission";
    public static final String BAI_DANG_TAO = "BaiDang.Tao";
    public static final String BAI_DANG_DUYET = "BaiDang.Duyet";
    public static final String BAI_DANG_XOA_BAT_KY = "BaiDang.XoaBatKy";
    public static final String DANH_MUC_QUAN_LY = "DanhMuc.QuanLy";
    public static final String BANNER_QUAN_LY = "Banner.QuanLy";
    public static final String DICH_VU_QUAN_LY = "DichVu.QuanLy";
    public static final String BAO_CAO_XU_LY = "BaoCao.XuLy";
    public static final String NGUOI_DUNG_XEM = "NguoiDung.Xem";
    public static final String NGUOI_DUNG_KHOA = "NguoiDung.Khoa";
    public static final String PHAN_QUYEN_QUAN_LY = "PhanQuyen.QuanLy";

    /** Mã chức năng -> tên hiển thị. */
    public static final Map<String, String> TEN_CHUC_NANG;

    static {
        Map<String, String> map = new LinkedHashMap<>();
        map.put(BAI_DANG_TAO, "Đăng bài");
        map.put(BAI_DANG_DUYET, "Duyệt / từ chối bài đăng");
        map.put(BAI_DANG_XOA_BAT_KY, "Xóa bài đăng của bất kỳ ai");
        map.put(DANH_MUC_QUAN_LY, "Quản lý danh mục");
        map.put(BANNER_QUAN_LY, "Quản lý banner");
        map.put(DICH_VU_QUAN_LY, "Quản lý dịch vụ");
        map.put(BAO_CAO_XU_LY, "Xử lý báo cáo vi phạm");
        map.put(NGUOI_DUNG_XEM, "Xem danh sách người dùng");
        map.put(NGUOI_DUNG_KHOA, "Khóa / mở khóa người dùng");
        map.put(PHAN_QUYEN_QUAN_LY, "Quản lý vai trò và phân quyền");
        TEN_CHUC_NANG = Collections.unmodifiableMap(map);
    }

    public static final Set<String> ALL = TEN_CHUC_NANG.keySet();

    private AppPermissions() {}
}
