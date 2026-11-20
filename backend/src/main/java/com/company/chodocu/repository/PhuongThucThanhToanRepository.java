package com.company.chodocu.repository;

import com.company.chodocu.entity.PhuongThucThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PhuongThucThanhToanRepository extends JpaRepository<PhuongThucThanhToan, Integer> {
    Optional<PhuongThucThanhToan> findByTenPhuongThucIgnoreCaseAndTrangThai(String tenPhuongThuc, String trangThai);
}
