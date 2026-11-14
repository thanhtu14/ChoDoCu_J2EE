package com.company.chodocu.repository;

import com.company.chodocu.entity.MaXacThuc;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MaXacThucRepository extends JpaRepository<MaXacThuc, MaXacThuc.Khoa> {
    Optional<MaXacThuc> findByIdNguoiDungAndNhaCungCapAndLoai(Integer idNguoiDung, String nhaCungCap, String loai);

    default Optional<MaXacThuc> tim(Integer idNguoiDung, String loai) {
        return findByIdNguoiDungAndNhaCungCapAndLoai(idNguoiDung, MaXacThuc.NHA_CUNG_CAP, loai);
    }
}
