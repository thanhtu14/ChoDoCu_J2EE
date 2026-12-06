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
import java.math.BigDecimal;
import jakarta.persistence.LockModeType;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, Integer> {
    // KPI toàn hệ thống: đếm giao dịch và cộng số tiền đã thanh toán thành công.
    @Query("select count(t.id), coalesce(sum(t.tongTien), 0) from ThanhToan t where t.trangThai = :status")
    List<Object[]> summarizeAllSuccessfulPayments(@Param("status") TrangThaiThanhToan status);

    // KPI toàn hệ thống: đếm giao dịch đang chờ và tổng số tiền cần xử lý.
    @Query("select count(t.id), coalesce(sum(t.tongTien), 0) from ThanhToan t where t.trangThai = :status")
    List<Object[]> summarizeAllPendingPayments(@Param("status") TrangThaiThanhToan status);

    // Đếm giao dịch thất bại và tổng số giao dịch để tính tỷ lệ thất bại.
    long countByTrangThai(TrangThaiThanhToan status);

    // Nhóm giao dịch theo phương thức thanh toán để tìm cổng/phương thức phổ biến nhất.
    @Query("select t.phuongThucThanhToan.tenPhuongThuc, count(t.id) from ThanhToan t group by t.phuongThucThanhToan.tenPhuongThuc order by count(t.id) desc")
    List<Object[]> countPaymentsByMethod();

    // Tải toàn bộ dữ liệu liên quan cho trang Admin; tìm kiếm, lọc và phân trang xử lý ở frontend.
    @Query("select t from ThanhToan t join fetch t.muaDichVu m join fetch m.dichVu join fetch m.nguoiDung join fetch t.phuongThucThanhToan order by t.ngayTao desc")
    List<ThanhToan> findAllDetailedForAdmin();

    // Chỉ đếm lượt mua có thanh toán thành công, gộp theo gói để phục vụ Admin.
    @Query("select m.dichVu.id, m.dichVu.tenDichVu, count(distinct m.id) from ThanhToan t join t.muaDichVu m where t.trangThai = :status group by m.dichVu.id, m.dichVu.tenDichVu order by count(distinct m.id) desc")
    List<Object[]> summarizeSuccessfulServicePurchases(@Param("status") TrangThaiThanhToan status);

    // Tổng hợp riêng thanh toán gói thành công trong khoảng thời gian, có thể lọc theo gói.
    @Query("select coalesce(sum(t.tongTien), 0), count(distinct m.id) from ThanhToan t join t.muaDichVu m where t.trangThai = :status and t.ngayThanhToan >= :from and t.ngayThanhToan < :to and (:serviceId is null or m.dichVu.id = :serviceId)")
    List<Object[]> summarizeServiceRevenueBetween(@Param("status") TrangThaiThanhToan status,
            @Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
            @Param("serviceId") Integer serviceId);

    // Dữ liệu gộp theo tháng và gói để service tính gói bán chạy, tăng trưởng, tỷ trọng.
    @Query("select year(t.ngayThanhToan), month(t.ngayThanhToan), m.dichVu.id, m.dichVu.tenDichVu, sum(t.tongTien), count(distinct m.id) from ThanhToan t join t.muaDichVu m where t.trangThai = :status and t.ngayThanhToan >= :from and t.ngayThanhToan < :to and (:serviceId is null or m.dichVu.id = :serviceId) group by year(t.ngayThanhToan), month(t.ngayThanhToan), m.dichVu.id, m.dichVu.tenDichVu")
    List<Object[]> summarizeServiceRevenueByMonth(@Param("status") TrangThaiThanhToan status,
            @Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
            @Param("serviceId") Integer serviceId);

    // Đếm người dùng duy nhất từng có thanh toán gói thành công.
    @Query("select count(distinct m.nguoiDung.id) from ThanhToan t join t.muaDichVu m where t.trangThai = :status")
    long countDistinctServiceBuyers(@Param("status") TrangThaiThanhToan status);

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
