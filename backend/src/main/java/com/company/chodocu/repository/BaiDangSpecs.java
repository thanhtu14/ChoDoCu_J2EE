package com.company.chodocu.repository;

import com.company.chodocu.entity.BaiDang;
import com.company.chodocu.entity.Hang;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.entity.SanPham;
import com.company.chodocu.enums.TrangThaiBaiDang;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Locale;

/** Điều kiện lọc bài đăng cho trang tìm kiếm công khai. */
public final class BaiDangSpecs {
    /** Không phân biệt hoa/thường và dấu tiếng Việt (kể cả đ/d): "dien thoai" khớp "Điện thoại". */
    private static final String COLLATION_KHONG_DAU = "Latin1_General_100_CI_AI";
    private static final int MAX_TU = 8;

    private BaiDangSpecs() {}

    /** Tin đang hiển thị công khai: đã duyệt và chưa hết hạn. */
    public static Specification<BaiDang> congKhai() {
        return (root, query, cb) -> cb.and(
                cb.equal(root.get("trangThai"), TrangThaiBaiDang.DA_DUYET),
                cb.or(cb.isNull(root.get("ngayHetHan")),
                        cb.greaterThan(root.<LocalDateTime>get("ngayHetHan"), LocalDateTime.now())));
    }

    /** Bộ lọc riêng cho bảng quản trị: không giới hạn trạng thái, có thể lọc trạng thái/danh mục/tỉnh và từ khóa. */
    public static Specification<BaiDang> quanTri(String trangThai, Integer idDanhMuc, Integer idThanhPho, String tuKhoa) {
        return (root, query, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            if (trangThai != null && !trangThai.isBlank()) {
                TrangThaiBaiDang status = switch (trangThai) {
                    case "ChoDuyet" -> TrangThaiBaiDang.CHO_DUYET;
                    case "DaDuyet" -> TrangThaiBaiDang.DA_DUYET;
                    case "TuChoi" -> TrangThaiBaiDang.TU_CHOI;
                    case "DaAn" -> TrangThaiBaiDang.DA_AN;
                    default -> throw new IllegalArgumentException("Trạng thái bài đăng không hợp lệ.");
                };
                filters.add(cb.equal(root.get("trangThai"), status));
            }
            if (idDanhMuc != null) filters.add(cb.equal(root.get("danhMuc").get("id"), idDanhMuc));
            if (idThanhPho != null) filters.add(cb.equal(root.get("thanhPho").get("id"), idThanhPho));
            if (tuKhoa != null && !tuKhoa.isBlank()) {
                String pattern = "%" + tuKhoa.trim().toLowerCase(Locale.ROOT) + "%";
                Join<BaiDang, NguoiDung> seller = root.join("nguoiDang", JoinType.LEFT);
                filters.add(cb.or(
                        cb.like(cb.lower(root.get("tieuDe")), pattern),
                        cb.like(cb.lower(root.get("maTin")), pattern),
                        cb.like(cb.lower(seller.get("hoTen")), pattern),
                        cb.like(cb.lower(root.get("soDienThoaiLienHe")), pattern)));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
    }

    public static Specification<BaiDang> thuocDanhMuc(Collection<Integer> idDanhMucs) {
        return (root, query, cb) -> root.get("danhMuc").get("id").in(idDanhMucs);
    }

    public static Specification<BaiDang> thanhPho(Integer id) {
        return (root, query, cb) -> cb.equal(root.get("thanhPho").get("id"), id);
    }

    public static Specification<BaiDang> phuongXa(Integer id) {
        return (root, query, cb) -> cb.equal(root.get("phuongXa").get("id"), id);
    }

    public static Specification<BaiDang> giaTu(BigDecimal gia) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("sanPham").get("giaTien"), gia);
    }

    public static Specification<BaiDang> giaDen(BigDecimal gia) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("sanPham").get("giaTien"), gia);
    }

    public static Specification<BaiDang> dangTrongNgay(int soNgay) {
        LocalDateTime tu = LocalDateTime.now().minusDays(soNgay);
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("ngayDang"), tu);
    }

    public static Specification<BaiDang> coThuongLuong() {
        return (root, query, cb) -> cb.isTrue(root.get("coThuongLuong"));
    }

    /**
     * Từ khoá: tách theo khoảng trắng, MỖI từ phải xuất hiện ở ít nhất một trong các trường
     * (tiêu đề, nội dung, mô tả, tên sản phẩm, hãng, danh mục, mã tin). Thứ tự từ không quan trọng:
     * "iphone 256" khớp "iPhone 14 Pro 256GB".
     */
    public static Specification<BaiDang> tuKhoa(String tuKhoa) {
        return tuKhoa(tuKhoa, false);
    }

    /**
     * @param xepTheoPhuHop true: sắp xếp theo độ phù hợp (điểm cao trước), sau đó tin đẩy, rồi tin mới.
     *                      Điểm mỗi từ: đầu từ trong tiêu đề 6, nằm trong tiêu đề 3, tên sản phẩm/hãng 2,
     *                      danh mục/mã tin 2, nội dung/mô tả 1. Khi dùng, gọi repository với Sort.unsorted().
     */
    public static Specification<BaiDang> tuKhoa(String tuKhoa, boolean xepTheoPhuHop) {
        List<String> tus = tachTu(tuKhoa);
        return (root, query, cb) -> {
            HibernateCriteriaBuilder hcb = (HibernateCriteriaBuilder) cb;
            Join<BaiDang, SanPham> sanPham = root.join("sanPham", JoinType.INNER);
            Join<SanPham, Hang> hang = sanPham.join("hang", JoinType.LEFT);
            Expression<String> tieuDe = hcb.collate(root.get("tieuDe"), COLLATION_KHONG_DAU);
            Expression<String> noiDung = hcb.collate(root.get("noiDung"), COLLATION_KHONG_DAU);
            Expression<String> moTa = hcb.collate(root.get("moTa"), COLLATION_KHONG_DAU);
            Expression<String> maTin = hcb.collate(root.get("maTin"), COLLATION_KHONG_DAU);
            Expression<String> tenSanPham = hcb.collate(sanPham.get("tenSanPham"), COLLATION_KHONG_DAU);
            Expression<String> tenHang = hcb.collate(hang.get("tenHang"), COLLATION_KHONG_DAU);
            Expression<String> tenDanhMuc = hcb.collate(root.get("danhMuc").get("tenDanhMuc"), COLLATION_KHONG_DAU);

            List<Predicate> moiTu = new ArrayList<>();
            Expression<Integer> diem = cb.literal(0);
            for (String tu : tus) {
                String e = escapeLike(tu);
                String chua = "%" + e + "%";
                Predicate oTieuDe = cb.like(tieuDe, chua, '\\');
                Predicate oSanPham = cb.or(cb.like(tenSanPham, chua, '\\'), cb.like(tenHang, chua, '\\'));
                Predicate oDanhMuc = cb.or(cb.like(tenDanhMuc, chua, '\\'), cb.like(maTin, chua, '\\'));
                Predicate oNoiDung = cb.or(cb.like(noiDung, chua, '\\'), cb.like(moTa, chua, '\\'));
                moiTu.add(cb.or(oTieuDe, oSanPham, oDanhMuc, oNoiDung));
                if (xepTheoPhuHop) {
                    Predicate dauTuTieuDe = cb.or(cb.like(tieuDe, e + "%", '\\'), cb.like(tieuDe, "% " + e + "%", '\\'));
                    diem = cb.sum(diem, cb.sum(
                            cb.sum(diemNeu(cb, dauTuTieuDe, 6), diemNeu(cb, oTieuDe, 3)),
                            cb.sum(cb.sum(diemNeu(cb, oSanPham, 2), diemNeu(cb, oDanhMuc, 2)), diemNeu(cb, oNoiDung, 1))));
                }
            }
            // Câu đếm (count) không cần ORDER BY.
            if (xepTheoPhuHop && query.getResultType() != Long.class && query.getResultType() != long.class) {
                query.orderBy(cb.desc(diem), cb.desc(root.get("uuTien")), cb.desc(root.get("ngayDang")));
            }
            return cb.and(moiTu.toArray(Predicate[]::new));
        };
    }

    private static Expression<Integer> diemNeu(jakarta.persistence.criteria.CriteriaBuilder cb, Predicate dieuKien, int diem) {
        return cb.<Integer>selectCase().when(dieuKien, diem).otherwise(0);
    }

    /** Chuẩn hoá từ khoá: bỏ khoảng trắng thừa, tối đa {@value #MAX_TU} từ. */
    public static List<String> tachTu(String tuKhoa) {
        if (tuKhoa == null) return List.of();
        return Arrays.stream(tuKhoa.trim().split("\\s+"))
                .filter(s -> !s.isBlank()).distinct().limit(MAX_TU).toList();
    }

    private static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_").replace("[", "\\[");
    }
}
