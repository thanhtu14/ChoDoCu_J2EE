package com.company.chodocu.service;

import com.company.chodocu.dto.danhmuc.ThuocTinhDto;
import com.company.chodocu.entity.DanhMuc;
import com.company.chodocu.entity.ThuocTinh;
import com.company.chodocu.repository.DanhMucRepository;
import com.company.chodocu.repository.ThuocTinhRepository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
public class ThuocTinhService {
    private static final ObjectMapper JSON = new ObjectMapper();
    private final ThuocTinhRepository repository;
    private final DanhMucRepository danhMucs;

    public ThuocTinhService(ThuocTinhRepository repository, DanhMucRepository danhMucs) {
        this.repository = repository;
        this.danhMucs = danhMucs;
    }

    /** Thuộc tính áp dụng cho danh mục: thuộc tính chung + của danh mục đó + của các danh mục cha. */
    @Transactional(readOnly = true)
    public List<ThuocTinh> theoDanhMuc(Integer idDanhMuc) {
        DanhMuc dm = danhMucs.findById(idDanhMuc)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục."));
        Set<Integer> ids = new LinkedHashSet<>();
        for (DanhMuc cur = dm; cur != null && ids.add(cur.getId()); cur = cur.getDanhMucCha()) { }
        return repository.timTheoDanhMuc(ids);
    }

    @Transactional(readOnly = true)
    public List<ThuocTinhDto> dtoTheoDanhMuc(Integer idDanhMuc) {
        return theoDanhMuc(idDanhMuc).stream().map(ThuocTinhService::toDto).toList();
    }

    public static List<String> luaChon(ThuocTinh t) {
        try {
            String raw = t.getDanhSachGiaTriLuaChon();
            return raw == null || raw.isBlank() ? List.of() : JSON.readValue(raw, new TypeReference<List<String>>() { });
        } catch (Exception e) {
            return List.of();
        }
    }

    private static ThuocTinhDto toDto(ThuocTinh t) {
        return new ThuocTinhDto(t.getId(), t.getTenThuocTinh(), t.getKieuDuLieu(), luaChon(t), t.isBatBuoc(), t.getThuTu(),
                t.getThuocTinhCha() == null ? null : t.getThuocTinhCha().getId());
    }
}
