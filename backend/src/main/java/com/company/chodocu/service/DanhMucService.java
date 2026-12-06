package com.company.chodocu.service;

import com.company.chodocu.dto.danhmuc.CapNhatDanhMucRequest;
import com.company.chodocu.dto.danhmuc.DanhMucDto;
import com.company.chodocu.dto.danhmuc.TaoDanhMucRequest;
import com.company.chodocu.entity.DanhMuc;
import com.company.chodocu.repository.DanhMucRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@Service
public class DanhMucService {
    private final DanhMucRepository repository;

    public DanhMucService(DanhMucRepository repository) { this.repository = repository; }

    /** Cây danh mục: các danh mục gốc kèm danh mục con lồng nhau. */
    @Transactional(readOnly = true)
    public List<DanhMucDto> getCay() {
        List<DanhMuc> all = repository.findAllByOrderByTenDanhMucAsc();
        Map<Integer, List<DanhMuc>> childrenByParent = new java.util.HashMap<>();
        for (DanhMuc category : all) {
            if (category.getDanhMucCha() != null) {
                childrenByParent.computeIfAbsent(category.getDanhMucCha().getId(), ignored -> new java.util.ArrayList<>()).add(category);
            }
        }
        return all.stream().filter(category -> category.getDanhMucCha() == null)
                .map(category -> toDto(category, childrenByParent)).toList();
    }

    @Transactional
    public DanhMucDto tao(TaoDanhMucRequest request) {
        DanhMuc category = new DanhMuc();
        category.setTenDanhMuc(request.tenDanhMuc().trim());
        category.setAnhDanhMuc(request.anhDanhMuc());
        if (request.idDanhMucCha() != null) {
            DanhMuc parent = repository.findById(request.idDanhMucCha())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục cha."));
            if (!"HoatDong".equals(parent.getTrangThai())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Không thể tạo danh mục con khi danh mục cha đang ngừng hoạt động.");
            }
            category.setDanhMucCha(parent);
        }
        category.setTrangThai("HoatDong");
        return toDto(repository.save(category), Map.of());
    }

    @Transactional
    public DanhMucDto capNhat(Integer id, CapNhatDanhMucRequest request) {
        DanhMuc category = timTheoId(id);
        category.setTenDanhMuc(request.tenDanhMuc().trim());
        category.setAnhDanhMuc(request.anhDanhMuc());
        String trangThai = chuanHoaTrangThai(request.trangThai());
        if (category.getDanhMucCha() != null
                && "NgungHoatDong".equals(category.getDanhMucCha().getTrangThai())
                && "HoatDong".equals(trangThai)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Không thể kích hoạt danh mục con khi danh mục cha đang ngừng hoạt động.");
        }
        category.setTrangThai(trangThai);
        if (category.getDanhMucCha() == null) {
            repository.save(category);
            if ("NgungHoatDong".equals(trangThai)) {
                capNhatTrangThaiDanhMucCon(category, trangThai);
            }
        } else {
            repository.save(category);
        }
        return toDto(category, Map.of());
    }

    @Transactional
    public void xoa(Integer id) {
        DanhMuc category = timTheoId(id);
        capNhatTrangThaiVaDanhMucCon(category, "NgungHoatDong");
    }

    private void capNhatTrangThaiDanhMucCon(DanhMuc category, String trangThai) {
        repository.findAllByDanhMucCha_IdOrderByTenDanhMucAsc(category.getId())
                .forEach(child -> {
                    child.setTrangThai(trangThai);
                    repository.save(child);
                    capNhatTrangThaiDanhMucCon(child, trangThai);
                });
    }

    private void capNhatTrangThaiVaDanhMucCon(DanhMuc category, String trangThai) {
        category.setTrangThai(trangThai);
        repository.save(category);
        repository.findAllByDanhMucCha_IdOrderByTenDanhMucAsc(category.getId())
                .forEach(child -> capNhatTrangThaiVaDanhMucCon(child, trangThai));
    }

    private String chuanHoaTrangThai(String trangThai) {
        if ("HoatDong".equalsIgnoreCase(trangThai) || "Hoạt động".equalsIgnoreCase(trangThai)) return "HoatDong";
        if ("NgungHoatDong".equalsIgnoreCase(trangThai) || "Ngừng hoạt động".equalsIgnoreCase(trangThai)
                || "Ngung hoạt động".equalsIgnoreCase(trangThai)) return "NgungHoatDong";
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái phải là HoatDong hoặc NgungHoatDong.");
    }

    private DanhMuc timTheoId(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục."));
    }

    private DanhMucDto toDto(DanhMuc category, Map<Integer, List<DanhMuc>> childrenByParent) {
        List<DanhMucDto> children = childrenByParent.getOrDefault(category.getId(), List.of()).stream()
                .map(child -> toDto(child, childrenByParent)).toList();
        return new DanhMucDto(category.getId(), category.getDanhMucCha() == null ? null : category.getDanhMucCha().getId(),
                category.getTenDanhMuc(), category.getAnhDanhMuc(), category.getTrangThai(), children);
    }
}
