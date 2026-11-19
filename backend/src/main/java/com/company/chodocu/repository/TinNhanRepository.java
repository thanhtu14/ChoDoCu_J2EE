package com.company.chodocu.repository;

import com.company.chodocu.entity.TinNhan;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TinNhanRepository extends JpaRepository<TinNhan, Integer> {
    Page<TinNhan> findAllByHoiThoai_IdOrderByNgayTaoDesc(Integer conversationId, Pageable pageable);

    @Modifying
    @Query("update TinNhan m set m.daXem = true where m.hoiThoai.id = :conversationId and m.idNguoiGui.id <> :userId and m.daXem = false")
    int markReadByOtherParticipant(@Param("conversationId") Integer conversationId, @Param("userId") Integer userId);

    /** Số tin người khác gửi cho userId mà userId chưa xem (trên mọi hội thoại). */
    @Query("""
            select count(m) from TinNhan m
            where m.daXem = false and m.idNguoiGui.id <> :userId
              and (m.hoiThoai.idNguoiDung1.id = :userId or m.hoiThoai.idNguoiDung2.id = :userId)""")
    long countUnread(@Param("userId") Integer userId);
}
