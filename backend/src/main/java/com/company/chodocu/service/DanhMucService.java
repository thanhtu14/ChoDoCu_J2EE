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
import java.util.stream.Collectors;

@Service
public class DanhMucService {
    private final DanhMucRepository repository;

    public DanhMucService(DanhMucRepository repository) { this.repository = repository; }

    /** Cây danh mục: các danh mục gốc kèm danh mục con lồng nhau. */
    @Transactional(readOnly = true)
    public List<DanhMucDto> getCay() {
        List<DanhMuc> all = repository.findAllByOrderByTenDanhMucAsc();
        Map<Integer, List<DanhMuc>> childrenByParent = all.stream()
                .filter(category -> category.getDanhMucCha() != null)
                .collect(Collectors.groupingBy(category -> category.getDanhMucCha().getId()));
        return all.stream().filter(category -> category.getDanhMucCha() == null)
                .map(category -> toDto(category, childrenByParent)).toList();
    }

    @Transactional
    public DanhMucDto tao(TaoDanhMucRequest request) {
        DanhMuc category = new DanhMuc();
        category.setTenDanhMuc(request.tenDanhMuc().trim());
        category.setAnhDanhMuc(request.anhDanhMuc());
        if (request.idDanhMucCha() != null) {
            category.setDanhMucCha(repository.findById(request.idDanhMucCha())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục cha.")));
        }
        return toDto(repository.save(category), Map.of());
    }

    @Transactional
    public DanhMucDto capNhat(Integer id, CapNhatDanhMucRequest request) {
        DanhMuc category = timTheoId(id);
        category.setTenDanhMuc(request.tenDanhMuc().trim());
        category.setAnhDanhMuc(request.anhDanhMuc());
        category.setTrangThai(request.trangThai());
        return toDto(repository.save(category), Map.of());
    }

    @Transactional
    public void xoa(Integer id) {
        DanhMuc category = timTheoId(id);
        if (repository.existsByDanhMucCha_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Không thể xóa danh mục đang có danh mục con.");
        }
        repository.delete(category);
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
