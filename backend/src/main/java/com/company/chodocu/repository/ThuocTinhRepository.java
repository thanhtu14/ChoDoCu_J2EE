package com.company.chodocu.repository;

import com.company.chodocu.entity.ThuocTinh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ThuocTinhRepository extends JpaRepository<ThuocTinh, Integer> {
    /** Thuộc tính đang hoạt động dùng chung (idDanhMuc NULL) hoặc gắn với một trong các danh mục đã cho. */
    @Query("select t from ThuocTinh t where t.trangThai = 'HoatDong' and (t.danhMuc is null or t.danhMuc.id in :ids) order by t.thuTu, t.id")
    List<ThuocTinh> timTheoDanhMuc(@Param("ids") Collection<Integer> ids);
}
