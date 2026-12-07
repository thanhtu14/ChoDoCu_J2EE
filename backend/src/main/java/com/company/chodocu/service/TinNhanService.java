package com.company.chodocu.service;

import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.dto.tinnhan.GuiTinNhanRequest;
import com.company.chodocu.dto.tinnhan.HoiThoaiResponse;
import com.company.chodocu.dto.tinnhan.TinNhanResponse;
import com.company.chodocu.entity.HoiThoai;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.entity.TinNhan;
import com.company.chodocu.realtime.SuKienTinNhan;
import com.company.chodocu.repository.HoiThoaiRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.repository.TinNhanRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

@Service
public class TinNhanService {
    private final HoiThoaiRepository conversations;
    private final TinNhanRepository messages;
    private final NguoiDungRepository users;
    private final ThongBaoService thongBaoService;
    private final ApplicationEventPublisher events;

    public TinNhanService(HoiThoaiRepository conversations, TinNhanRepository messages, NguoiDungRepository users,
                          ThongBaoService thongBaoService, ApplicationEventPublisher events) {
        this.conversations = conversations;
        this.messages = messages;
        this.users = users;
        this.thongBaoService = thongBaoService;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<HoiThoaiResponse> danhSachHoiThoai(int userId) {
        return conversations.findAllByIdNguoiDung1_IdOrIdNguoiDung2_IdOrderByTinNhanCuoiDesc(userId, userId).stream()
                .map(conversation -> {
                    NguoiDung other = conversation.getIdNguoiDung1().getId().equals(userId)
                            ? conversation.getIdNguoiDung2() : conversation.getIdNguoiDung1();
                    TinNhan last = conversation.getTinNhans().stream()
                            .max(Comparator.comparing(TinNhan::getNgayTao)).orElse(null);
                    return new HoiThoaiResponse(conversation.getId(), other.getId(), other.getHoTen(),
                            other.getAnhNguoiDung(), last == null ? null : toDto(last));
                }).toList();
    }

    /** Danh sách tin nhắn của hội thoại; đồng thời đánh dấu đã xem các tin của người kia. */
    @Transactional
    public PagedResponse<TinNhanResponse> danhSachTinNhan(int userId, Integer idHoiThoai, int page, int pageSize) {
        HoiThoai conversation = conversations.findById(idHoiThoai)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hội thoại."));
        if (!conversation.getIdNguoiDung1().getId().equals(userId) && !conversation.getIdNguoiDung2().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem hội thoại này.");
        }
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(pageSize, 1), 100);
        var result = messages.findAllByHoiThoai_IdOrderByNgayTaoDesc(idHoiThoai, PageRequest.of(safePage - 1, safeSize));
        if (messages.markReadByOtherParticipant(idHoiThoai, userId) > 0) {
            Integer otherId = conversation.getIdNguoiDung1().getId().equals(userId)
                    ? conversation.getIdNguoiDung2().getId() : conversation.getIdNguoiDung1().getId();
            events.publishEvent(new SuKienTinNhan(SuKienTinNhan.Loai.DA_XEM, idHoiThoai, userId, otherId));
        }
        return PagedResponse.of(result, this::toDto, safePage, safeSize);
    }

    /** Đánh dấu đã xem các tin của người kia trong hội thoại (gọi khi đang mở hội thoại và có tin mới tới). */
    @Transactional
    public void danhDauDaXem(int userId, Integer idHoiThoai) {
        HoiThoai conversation = conversations.findById(idHoiThoai)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hội thoại."));
        boolean is1 = conversation.getIdNguoiDung1().getId().equals(userId);
        if (!is1 && !conversation.getIdNguoiDung2().getId().equals(userId))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem hội thoại này.");
        if (messages.markReadByOtherParticipant(idHoiThoai, userId) > 0) {
            Integer otherId = is1 ? conversation.getIdNguoiDung2().getId() : conversation.getIdNguoiDung1().getId();
            events.publishEvent(new SuKienTinNhan(SuKienTinNhan.Loai.DA_XEM, idHoiThoai, userId, otherId));
        }
    }

    @Transactional
    public TinNhanResponse gui(int senderId, GuiTinNhanRequest request) {
        if (senderId == request.idNguoiNhan())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không thể tự nhắn tin cho chính mình.");
        NguoiDung sender = users.findById(senderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."));
        NguoiDung recipient = users.findById(request.idNguoiNhan())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy người nhận."));
        int first = Math.min(senderId, request.idNguoiNhan());
        int second = Math.max(senderId, request.idNguoiNhan());
        HoiThoai conversation = conversations.findByIdNguoiDung1_IdAndIdNguoiDung2_Id(first, second).orElseGet(() -> {
            HoiThoai created = new HoiThoai();
            created.setIdNguoiDung1(users.getReferenceById(first));
            created.setIdNguoiDung2(users.getReferenceById(second));
            return conversations.save(created);
        });
        String noiDung = request.noiDung().trim();
        TinNhan message = new TinNhan();
        message.setHoiThoai(conversation);
        message.setIdNguoiGui(sender);
        message.setNoiDung(noiDung);
        message.setNgayTao(LocalDateTime.now());
        TinNhan saved = messages.save(message);
        conversation.setTinNhanCuoi(saved.getNgayTao());

        thongBaoService.tao(recipient, "Bạn có tin nhắn mới", noiDung);
        TinNhanResponse dto = toDto(saved);
        events.publishEvent(new SuKienTinNhan(SuKienTinNhan.Loai.TIN_MOI, conversation.getId(), senderId, recipient.getId(), dto));
        return dto;
    }

    private TinNhanResponse toDto(TinNhan x) {
        return new TinNhanResponse(x.getId(), x.getHoiThoai().getId(), x.getIdNguoiGui().getId(), x.getNoiDung(),
                x.isDaXem(), x.getNgayTao());
    }
}
