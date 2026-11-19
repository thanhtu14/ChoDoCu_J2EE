package com.company.chodocu.service;

import com.company.chodocu.entity.PhuongXa;
import com.company.chodocu.entity.ThanhPho;
import com.company.chodocu.repository.PhuongXaRepository;
import com.company.chodocu.repository.ThanhPhoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class DiaChiService {
    private final ThanhPhoRepository thanhPhoRepository;
    private final PhuongXaRepository phuongXaRepository;

    public DiaChiService(ThanhPhoRepository thanhPhoRepository, PhuongXaRepository phuongXaRepository) {
        this.thanhPhoRepository = thanhPhoRepository;
        this.phuongXaRepository = phuongXaRepository;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSachThanhPho() {
        return thanhPhoRepository.findAll().stream().map(this::thanhPhoDto).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSachPhuongXa(Integer idThanhPho) {
        return phuongXaRepository.findAllByThanhPho_IdOrderByTenPhuongXaAsc(idThanhPho).stream()
                .map(this::phuongXaDto).toList();
    }

    private Map<String, Object> thanhPhoDto(ThanhPho item) {
        return Map.of("id", item.getId(), "tenThanhPho", item.getTenThanhPho());
    }

    private Map<String, Object> phuongXaDto(PhuongXa item) {
        return Map.of("id", item.getId(), "tenPhuongXa", item.getTenPhuongXa(), "idThanhPho", item.getThanhPho().getId());
    }
}
