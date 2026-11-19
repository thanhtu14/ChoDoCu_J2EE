package com.company.chodocu.service;

import com.company.chodocu.dto.banner.BannerResponse;
import com.company.chodocu.dto.banner.TaoBannerRequest;
import com.company.chodocu.entity.Banner;
import com.company.chodocu.repository.BannerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class BannerService {
    private final BannerRepository repository;

    public BannerService(BannerRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public List<BannerResponse> danhSach(String viTri) {
        List<Banner> banners = viTri == null || viTri.isBlank()
                ? repository.findAllByOrderByIdDesc()
                : repository.findAllByViTriOrderByIdDesc(viTri);
        return banners.stream().map(this::toDto).toList();
    }

    @Transactional
    public BannerResponse tao(TaoBannerRequest request) {
        Banner banner = new Banner();
        banner.setHinhAnh(request.hinhAnh());
        banner.setViTri(request.viTri());
        banner.setTrangThai("HoatDong");
        banner.setNgaySua(LocalDateTime.now());
        return toDto(repository.save(banner));
    }

    @Transactional
    public void xoa(Integer id) {
        if (!repository.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy banner.");
        repository.deleteById(id);
    }

    private BannerResponse toDto(Banner banner) {
        return new BannerResponse(banner.getId(), banner.getHinhAnh(), banner.getViTri(), banner.getNgaySua());
    }
}
