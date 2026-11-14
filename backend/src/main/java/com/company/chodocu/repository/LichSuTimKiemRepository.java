package com.company.chodocu.repository;

import com.company.chodocu.entity.LichSuTimKiem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LichSuTimKiemRepository extends JpaRepository<LichSuTimKiem, Integer> {
    List<LichSuTimKiem> findAllByNguoiDung_IdOrderByNgayTaoDesc(Integer idNguoiDung, Pageable pageable);
}
