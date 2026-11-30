package com.company.chodocu.repository;

import com.company.chodocu.entity.ThanhToan;
import com.company.chodocu.enums.TrangThaiThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, Integer> {
    // Chỉ đếm lượt mua có thanh toán thành công, gộp theo gói để phục vụ Admin.
    @Query("select m.dichVu.id, m.dichVu.tenDichVu, count(distinct m.id) from ThanhToan t join t.muaDichVu m where t.trangThai = :status group by m.dichVu.id, m.dichVu.tenDichVu order by count(distinct m.id) desc")
    List<Object[]> summarizeSuccessfulServicePurchases(@Param("status") TrangThaiThanhToan status);

    @Query(value = "select coalesce(sum(tongTien), convert(decimal(18,2), 0)), count(*) from thanhToan where trangThai = 'ThanhCong' and ngayThanhToan >= :from and ngayThanhToan < :to", nativeQuery = true)
    List<Object[]> summarizeSuccessfulBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    Optional<ThanhToan> findByMaGiaoDichNgoai(String reference);

    @Query("select p from ThanhToan p join fetch p.muaDichVu m join fetch m.dichVu join fetch m.nguoiDung join fetch p.phuongThucThanhToan where m.nguoiDung.id = :userId and m.dichVu.id = :serviceId and p.phuongThucThanhToan.id = :methodId and p.trangThai = :status and p.ngayHetHanThanhToan > :now order by p.ngayTao desc")
    List<ThanhToan> findReusablePending(@Param("userId") Integer userId, @Param("serviceId") Integer serviceId,
            @Param("methodId") Integer methodId, @Param("status") TrangThaiThanhToan status,
            @Param("now") LocalDateTime now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ThanhToan p join fetch p.muaDichVu m join fetch m.dichVu join fetch m.nguoiDung join fetch p.phuongThucThanhToan where p.id = :id")
    Optional<ThanhToan> findDetailedByIdForUpdate(@Param("id") Integer id);

    @Query("select p from ThanhToan p join fetch p.muaDichVu m join fetch m.dichVu join fetch m.nguoiDung join fetch p.phuongThucThanhToan where m.nguoiDung.id = :userId and p.trangThai = :status order by p.ngayTao desc")
    List<ThanhToan> findPendingByUser(@Param("userId") Integer userId, @Param("status") TrangThaiThanhToan status);

    @Query("select p from ThanhToan p join fetch p.muaDichVu m join fetch m.dichVu join fetch m.nguoiDung join fetch p.phuongThucThanhToan where m.nguoiDung.id = :userId order by p.ngayTao desc")
    List<ThanhToan> findHistoryByUser(@Param("userId") Integer userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ThanhToan p join fetch p.muaDichVu m join fetch m.dichVu join fetch m.nguoiDung join fetch p.phuongThucThanhToan where p.trangThai = :status and p.ngayHetHanThanhToan <= :now")
    List<ThanhToan> findExpired(@Param("status") TrangThaiThanhToan status, @Param("now") LocalDateTime now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ThanhToan p join fetch p.muaDichVu m join fetch m.dichVu join fetch m.nguoiDung join fetch p.phuongThucThanhToan where p.trangThai = :status and p.ngayHetHanThanhToan is null and p.ngayTao <= :createdBefore")
    List<ThanhToan> findStaleWithoutResumeWindow(@Param("status") TrangThaiThanhToan status,
            @Param("createdBefore") LocalDateTime createdBefore);
}
