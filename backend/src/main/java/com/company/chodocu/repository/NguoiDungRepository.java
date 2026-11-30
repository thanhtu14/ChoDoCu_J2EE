package com.company.chodocu.repository;

import com.company.chodocu.entity.NguoiDung;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NguoiDungRepository extends JpaRepository<NguoiDung, Integer> {
    Optional<NguoiDung> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsBySoDienThoai(String soDienThoai);

    @Query("select count(u) from NguoiDung u where u.trangThai = com.company.chodocu.enums.TrangThaiNguoiDung.HOAT_DONG")
    long countActiveUsers();

    @Query("select count(u) from NguoiDung u where u.trangThai = com.company.chodocu.enums.TrangThaiNguoiDung.HOAT_DONG and u.ngayTao >= :from and u.ngayTao < :to")
    long countActiveUsersBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("select year(u.ngayTao), month(u.ngayTao), count(u) from NguoiDung u where u.ngayTao >= :from and u.ngayTao < :to group by year(u.ngayTao), month(u.ngayTao)")
    List<Object[]> countRegistrationsByMonth(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
