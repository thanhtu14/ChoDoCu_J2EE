package com.company.chodocu.repository;

import com.company.chodocu.entity.LichSuTimKiem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface LichSuTimKiemRepository extends JpaRepository<LichSuTimKiem, Integer> {
    Optional<LichSuTimKiem> findFirstByNguoiDung_IdOrderByNgayTaoDesc(Integer idNguoiDung);

    /** Từ khoá đã tìm (không trùng), lần tìm gần nhất trước. Mỗi dòng: [tuKhoa, ngayTao]. */
    @Query("""
            select l.tuKhoa, max(l.ngayTao) from LichSuTimKiem l
            where l.nguoiDung.id = :idNguoiDung
            group by l.tuKhoa order by max(l.ngayTao) desc""")
    List<Object[]> lichSu(@Param("idNguoiDung") Integer idNguoiDung, Pageable pageable);

    /** Từ khoá được tìm nhiều nhất kể từ `tu`. Mỗi dòng: [tuKhoa, soLan]. */
    @Query("""
            select l.tuKhoa, count(l) from LichSuTimKiem l
            where l.ngayTao >= :tu
            group by l.tuKhoa order by count(l) desc, max(l.ngayTao) desc""")
    List<Object[]> phoBien(@Param("tu") LocalDateTime tu, Pageable pageable);

    @Modifying
    @Query("delete from LichSuTimKiem l where l.nguoiDung.id = :idNguoiDung")
    int xoaTatCa(@Param("idNguoiDung") Integer idNguoiDung);

    @Modifying
    @Query("delete from LichSuTimKiem l where l.nguoiDung.id = :idNguoiDung and l.tuKhoa = :tuKhoa")
    int xoa(@Param("idNguoiDung") Integer idNguoiDung, @Param("tuKhoa") String tuKhoa);
}
