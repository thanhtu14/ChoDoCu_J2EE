package com.company.chodocu.repository;

import com.company.chodocu.entity.NguoiDung;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NguoiDungRepository extends JpaRepository<NguoiDung, Integer> {
    @EntityGraph(attributePaths = "vaiTros")
    List<NguoiDung> findAllByOrderByNgayTaoDesc();

    Optional<NguoiDung> findByEmailIgnoreCase(String email);

    @EntityGraph(attributePaths = {"vaiTros", "vaiTros.claims"})
    @Query("select distinct u from NguoiDung u where u.id = :id")
    Optional<NguoiDung> findWithRolesAndClaimsById(@Param("id") Integer id);

    @Query("select count(u) from NguoiDung u join u.vaiTros r where r.id = :roleId")
    long countUsersWithRole(@Param("roleId") Integer roleId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsBySoDienThoai(String soDienThoai);

    @Query("select count(u) from NguoiDung u where u.trangThai = com.company.chodocu.enums.TrangThaiNguoiDung.HOAT_DONG")
    long countActiveUsers();

    @Query("select count(u) from NguoiDung u where u.trangThai = com.company.chodocu.enums.TrangThaiNguoiDung.KHOA")
    long countLockedUsers();

    @Query("select count(u) from NguoiDung u where u.ngayTao >= :from and u.ngayTao < :to")
    long countRegistrationsBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("select count(u) from NguoiDung u where u.trangThai = com.company.chodocu.enums.TrangThaiNguoiDung.HOAT_DONG and u.ngayTao >= :from and u.ngayTao < :to")
    long countActiveUsersBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("select year(u.ngayTao), month(u.ngayTao), count(u) from NguoiDung u where u.ngayTao >= :from and u.ngayTao < :to group by year(u.ngayTao), month(u.ngayTao)")
    List<Object[]> countRegistrationsByMonth(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
