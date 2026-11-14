package com.company.chodocu.repository;

import com.company.chodocu.entity.DangNhapNgoai;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DangNhapNgoaiRepository extends JpaRepository<DangNhapNgoai, DangNhapNgoai.Khoa> {
    Optional<DangNhapNgoai> findByLoginProviderAndProviderKey(String loginProvider, String providerKey);

    boolean existsByNguoiDung_IdAndLoginProvider(Integer idNguoiDung, String loginProvider);
}
