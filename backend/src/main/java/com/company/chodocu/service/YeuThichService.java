package com.company.chodocu.service;

import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.dto.yeuthich.ToggleResponse;
import com.company.chodocu.dto.yeuthich.YeuThichResponse;
import com.company.chodocu.entity.BaiDang;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.entity.YeuThich;
import com.company.chodocu.repository.BaiDangRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.repository.YeuThichRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
public class YeuThichService {
    private final YeuThichRepository favorites;
    private final BaiDangRepository posts;
    private final NguoiDungRepository users;
    private final ThongBaoService thongBaoService;

    public YeuThichService(YeuThichRepository favorites, BaiDangRepository posts, NguoiDungRepository users,
                           ThongBaoService thongBaoService) {
        this.favorites = favorites;
        this.posts = posts;
        this.users = users;
        this.thongBaoService = thongBaoService;
    }

    /** Thích / bỏ thích bài đăng. Khi thích bài của người khác thì gửi thông báo cho người đăng. */
    @Transactional
    public ToggleResponse toggle(int userId, Integer idBaiDang) {
        BaiDang post = posts.findById(idBaiDang)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài đăng."));
        var existing = favorites.findByIdNguoiDung_IdAndIdBaiDang_Id(userId, idBaiDang);
        if (existing.isPresent()) {
            favorites.delete(existing.get());
            return new ToggleResponse(false);
        }
        NguoiDung user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."));
        YeuThich favorite = new YeuThich();
        favorite.setIdNguoiDung(user);
        favorite.setIdBaiDang(post);
        favorite.setNgayTao(LocalDateTime.now());
        favorites.save(favorite);

        if (!post.getNguoiDang().getId().equals(userId)) {
            thongBaoService.tao(post.getNguoiDang(), "Bài đăng của bạn có lượt thích mới",
                    "Bài đăng \"" + post.getTieuDe() + "\" vừa được một người dùng yêu thích.");
        }
        return new ToggleResponse(true);
    }

    @Transactional(readOnly = true)
    public PagedResponse<YeuThichResponse> danhSach(int userId, int page, int pageSize) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(pageSize, 1), 50);
        var result = favorites.findAllByIdNguoiDung_IdOrderByNgayTaoDesc(userId, PageRequest.of(safePage - 1, safeSize));
        return PagedResponse.of(result, this::toDto, safePage, safeSize);
    }

    private YeuThichResponse toDto(YeuThich f) {
        BaiDang post = f.getIdBaiDang();
        return new YeuThichResponse(f.getId(), post.getId(), post.getTieuDe(), post.getSanPham().getGiaTien(),
                post.anhDaiDien(), f.getNgayTao());
    }
}
