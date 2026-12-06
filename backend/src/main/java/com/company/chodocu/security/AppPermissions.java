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
    public record ChiTiet(String ten, String moTa) {}
    public static final Map<String, ChiTiet> DANH_MUC;
    public static final Map<String, String> TEN_CHUC_NANG;

    static {
        Map<String, ChiTiet> map = new LinkedHashMap<>();
        map.put(BAI_DANG_TAO, new ChiTiet("Đăng bài", "Tạo tin đăng mới trên sàn."));
        map.put(BAI_DANG_DUYET, new ChiTiet("Duyệt bài đăng", "Duyệt hoặc từ chối nội dung đang chờ."));
        map.put(BAI_DANG_XOA_BAT_KY, new ChiTiet("Gỡ bài đăng", "Ẩn hoặc xóa bài đăng vi phạm."));
        map.put(DANH_MUC_QUAN_LY, new ChiTiet("Quản lý danh mục", "Thêm, sửa và sắp xếp danh mục."));
        map.put(BANNER_QUAN_LY, new ChiTiet("Quản lý banner", "Thay đổi banner hiển thị trên trang chủ."));
        map.put(DICH_VU_QUAN_LY, new ChiTiet("Quản lý dịch vụ", "Quản lý gói dịch vụ và nội dung liên quan."));
        map.put(BAO_CAO_XU_LY, new ChiTiet("Xử lý báo cáo", "Tiếp nhận và xử lý báo cáo vi phạm."));
        map.put(NGUOI_DUNG_XEM, new ChiTiet("Xem người dùng", "Xem danh sách và hồ sơ tài khoản."));
        map.put(NGUOI_DUNG_KHOA, new ChiTiet("Khóa tài khoản", "Khóa hoặc mở khóa tài khoản người dùng."));
        map.put(PHAN_QUYEN_QUAN_LY, new ChiTiet("Quản lý phân quyền", "Tạo vai trò và phân quyền cho nhân viên."));
        DANH_MUC = Collections.unmodifiableMap(map);
        Map<String, String> names = new LinkedHashMap<>();
        map.forEach((code, detail) -> names.put(code, detail.ten()));
        TEN_CHUC_NANG = Collections.unmodifiableMap(names);
    }

    public static final Set<String> ALL = TEN_CHUC_NANG.keySet();

    private AppPermissions() {}
}
