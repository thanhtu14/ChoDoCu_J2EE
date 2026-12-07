package com.company.chodocu.service;

import com.company.chodocu.dto.baidang.BaiDangResponse;
import com.company.chodocu.dto.baidang.TaoBaiDangRequest;
import com.company.chodocu.entity.*;
import com.company.chodocu.enums.TrangThaiBaiDang;
import com.company.chodocu.enums.TrangThaiNguoiDung;
import com.company.chodocu.repository.DanhMucRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.repository.PhuongXaRepository;
import com.company.chodocu.repository.ThanhPhoRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.*;

/** Người dùng đăng tin mới: tạo sản phẩm (kèm giá trị thuộc tính theo danh mục), bài đăng và ảnh; tin chờ duyệt. */
@Service
public class DangTinService {
    private final EntityManager em;
    private final NguoiDungRepository users;
    private final DanhMucRepository danhMucs;
    private final ThanhPhoRepository thanhPhos;
    private final PhuongXaRepository phuongXas;
    private final ThuocTinhService thuocTinhs;
    private final BaiDangService baiDangs;

    public DangTinService(EntityManager em, NguoiDungRepository users, DanhMucRepository danhMucs,
                          ThanhPhoRepository thanhPhos, PhuongXaRepository phuongXas,
                          ThuocTinhService thuocTinhs, BaiDangService baiDangs) {
        this.em = em; this.users = users; this.danhMucs = danhMucs; this.thanhPhos = thanhPhos;
        this.phuongXas = phuongXas; this.thuocTinhs = thuocTinhs; this.baiDangs = baiDangs;
    }

    @Transactional
    public BaiDangResponse tao(int userId, TaoBaiDangRequest r) {
        NguoiDung user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tài khoản không tồn tại."));
        if (user.getTrangThai() != TrangThaiNguoiDung.HOAT_DONG)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa.");
        if (user.getLuotDang() <= 0)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn đã hết lượt đăng tin. Hãy mua gói dịch vụ để có thêm lượt.");
        DanhMuc danhMuc = danhMucs.findById(r.idDanhMuc())
                .orElseThrow(() -> loi("Danh mục không tồn tại."));
        ThanhPho thanhPho = thanhPhos.findById(r.idThanhPho())
                .orElseThrow(() -> loi("Thành phố không tồn tại."));
        PhuongXa phuongXa = null;
        if (r.idPhuongXa() != null) {
            phuongXa = phuongXas.findById(r.idPhuongXa()).orElseThrow(() -> loi("Phường/xã không tồn tại."));
            if (!phuongXa.getThanhPho().getId().equals(thanhPho.getId()))
                throw loi("Phường/xã không thuộc thành phố đã chọn.");
        }

        String noiDung = r.noiDung().trim();
        String moTa = r.moTa() == null || r.moTa().isBlank() ? noiDung : r.moTa().trim();
        if (moTa.length() > 1500) moTa = moTa.substring(0, 1500);

        SanPham sp = new SanPham();
        sp.setDanhMuc(danhMuc);
        sp.setTenSanPham(r.tenSanPham().trim());
        sp.setGiaTien(r.giaTien());
        sp.setMoTa(moTa);
        sp.getThuocTinhs().addAll(giaTriThuocTinh(sp, danhMuc.getId(), r.thuocTinhs()));
        em.persist(sp);

        BaiDang post = new BaiDang();
        post.setMaTin(taoMaTin());
        post.setNguoiDang(user);
        post.setSanPham(sp);
        post.setDanhMuc(danhMuc);
        post.setThanhPho(thanhPho);
        post.setPhuongXa(phuongXa);
        post.setTieuDe(r.tieuDe().trim());
        post.setNoiDung(noiDung);
        post.setMoTa(moTa);
        post.setGia(r.giaTien());
        post.setDiaChi(r.diaChi().trim());
        post.setDiaChiChiTiet(r.diaChiChiTiet().trim());
        post.setSoDienThoaiLienHe(user.coSoDienThoai() ? user.getSoDienThoai() : "");
        post.setTrangThai(TrangThaiBaiDang.CHO_DUYET);
        em.persist(post);

        List<String> urls = r.urlAnhs().stream().map(String::trim).filter(u -> !u.isEmpty()).toList();
        for (int i = 0; i < urls.size(); i++) {
            HinhAnhBaiDang anh = new HinhAnhBaiDang();
            anh.setBaiDang(post);
            anh.setThuTu(i);
            anh.setDuongDan(urls.get(i));
            anh.setLaAnhBia(i == 0);
            em.persist(anh);
            post.getHinhAnhs().add(anh);
        }
        // Mỗi tin đăng trừ 1 lượt đăng của người dùng.
        user.setLuotDang(user.getLuotDang() - 1);
        em.flush();
        return baiDangs.toDto(post);
    }

    /** Đẩy tin: đưa tin đã duyệt của chính người dùng lên đầu danh sách, trừ 1 lượt đẩy. */
    @Transactional
    public void dayTin(int userId, Integer idBaiDang) {
        BaiDang post = em.find(BaiDang.class, idBaiDang);
        if (post == null || !post.getNguoiDang().getId().equals(userId))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tin đăng.");
        if (post.getTrangThai() != TrangThaiBaiDang.DA_DUYET)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ đẩy được tin đã được duyệt.");
        NguoiDung user = post.getNguoiDang();
        if (user.getLuotDay() <= 0)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn đã hết lượt đẩy tin. Hãy mua gói dịch vụ để có thêm lượt.");
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        post.setNgayDayTin(now);
        post.setUuTien(now);
        user.setLuotDay(user.getLuotDay() - 1);
    }

    /** Kiểm tra giá trị thuộc tính theo cấu hình của danh mục (bắt buộc, kiểu số, danh sách lựa chọn). */
    private List<SanPhamThuocTinh> giaTriThuocTinh(SanPham sp, Integer idDanhMuc, List<TaoBaiDangRequest.GiaTriThuocTinh> input) {
        Map<Integer, String> giaTri = new HashMap<>();
        if (input != null) for (var v : input) {
            if (v == null || v.idThuocTinh() == null) continue;
            giaTri.put(v.idThuocTinh(), v.giaTri() == null ? "" : v.giaTri().trim());
        }
        List<ThuocTinh> apDung = thuocTinhs.theoDanhMuc(idDanhMuc);
        Set<Integer> hopLe = new HashSet<>();
        List<SanPhamThuocTinh> ketQua = new ArrayList<>();
        for (ThuocTinh t : apDung) {
            hopLe.add(t.getId());
            String v = giaTri.getOrDefault(t.getId(), "");
            if (v.isEmpty()) {
                if (t.isBatBuoc()) throw loi("Vui lòng nhập \"" + t.getTenThuocTinh() + "\".");
                continue;
            }
            switch (t.getKieuDuLieu()) {
                case "Number" -> {
                    try { if (new BigDecimal(v).signum() < 0) throw new NumberFormatException(); }
                    catch (NumberFormatException e) { throw loi("\"" + t.getTenThuocTinh() + "\" phải là số không âm."); }
                }
                case "Select" -> {
                    List<String> options = ThuocTinhService.luaChon(t);
                    if (!options.isEmpty() && !options.contains(v))
                        throw loi("Giá trị \"" + v + "\" không hợp lệ cho \"" + t.getTenThuocTinh() + "\".");
                }
                case "Boolean" -> {
                    if (!v.equals("true") && !v.equals("false")) throw loi("\"" + t.getTenThuocTinh() + "\" không hợp lệ.");
                }
                default -> { }
            }
            SanPhamThuocTinh spt = new SanPhamThuocTinh();
            spt.setSanPham(sp);
            spt.setThuocTinh(t);
            spt.setGiaTri(v);
            ketQua.add(spt);
        }
        for (Integer id : giaTri.keySet())
            if (!hopLe.contains(id)) throw loi("Thuộc tính không thuộc danh mục đã chọn.");
        return ketQua;
    }

    private String taoMaTin() {
        Number n = (Number) em.createNativeQuery("SELECT NEXT VALUE FOR dbo.maTinSequence").getSingleResult();
        return "CD" + String.format("%05d", n.intValue());
    }

    private static ResponseStatusException loi(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
