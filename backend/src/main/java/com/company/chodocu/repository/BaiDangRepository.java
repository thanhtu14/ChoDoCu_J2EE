package com.company.chodocu.repository;

import com.company.chodocu.entity.BaiDang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import com.company.chodocu.enums.TrangThaiBaiDang;

public interface BaiDangRepository extends JpaRepository<BaiDang, Integer>, JpaSpecificationExecutor<BaiDang> {
    Page<BaiDang> findAllByNguoiDang_IdOrderByNgayDangDesc(Integer userId, Pageable pageable);

    @Query("select count(b) from BaiDang b where b.trangThai = com.company.chodocu.enums.TrangThaiBaiDang.DA_DUYET")
    long countActivePosts();
    long countByTrangThai(TrangThaiBaiDang trangThai);

    @Query("select count(b) from BaiDang b where b.trangThai = com.company.chodocu.enums.TrangThaiBaiDang.DA_DUYET and b.ngayDang >= :from and b.ngayDang < :to")
    long countActivePostsBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("select year(b.ngayDang), month(b.ngayDang), count(b) from BaiDang b where b.ngayDang >= :from and b.ngayDang < :to group by year(b.ngayDang), month(b.ngayDang)")
    List<Object[]> countPostsByMonth(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query(value = "with DanhMucGoc as (" +
            "select idDanhMuc, idDanhMuc as idDanhMucChinh from danhMuc where idDanhMucCha is null " +
            "union all " +
            "select con.idDanhMuc, cha.idDanhMucChinh from danhMuc con " +
            "join DanhMucGoc cha on con.idDanhMucCha = cha.idDanhMuc) " +
            "select g.idDanhMucChinh, dm.tenDanhMuc, count(*) " +
            "from baiDang b join DanhMucGoc g on g.idDanhMuc = b.idDanhMuc " +
            "join danhMuc dm on dm.idDanhMuc = g.idDanhMucChinh " +
            "where b.trangThai = 'DaDuyet' " +
            "group by g.idDanhMucChinh, dm.tenDanhMuc order by count(*) desc option (maxrecursion 100)", nativeQuery = true)
    List<Object[]> countApprovedPostsByMainCategory();

    Page<BaiDang> findAllByOrderByNgayDangDesc(Pageable pageable);
}
