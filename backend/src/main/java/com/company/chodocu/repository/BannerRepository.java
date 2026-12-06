package com.company.chodocu.repository;

import com.company.chodocu.entity.Banner;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BannerRepository extends JpaRepository<Banner, Integer> {
    List<Banner> findAllByViTriOrderByIdDesc(String viTri);
    List<Banner> findAllByOrderByIdDesc();
    Optional<Banner> findFirstByViTriOrderByIdDesc(String viTri);
    Optional<Banner> findFirstByViTriAndTrangThaiOrderByIdDesc(String viTri, String trangThai);
}
