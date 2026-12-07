package com.company.chodocu.realtime;

/**
 * Sự kiện nội bộ phát ra trong transaction khi có tin nhắn mới hoặc tin vừa được đọc.
 * {@link RealtimeService} chỉ xử lý sau khi transaction commit thành công.
 *
 * @param loai        TIN_MOI hoặc DA_XEM
 * @param idHoiThoai  hội thoại liên quan
 * @param idNguoiGui  TIN_MOI: người gửi; DA_XEM: người vừa đọc
 * @param idNguoiNhan TIN_MOI: người nhận; DA_XEM: người có tin vừa được đọc
 */
public record SuKienTinNhan(Loai loai, Integer idHoiThoai, Integer idNguoiGui, Integer idNguoiNhan,
                            com.company.chodocu.dto.tinnhan.TinNhanResponse tinNhan) {
    public enum Loai { TIN_MOI, DA_XEM }

    public SuKienTinNhan(Loai loai, Integer idHoiThoai, Integer idNguoiGui, Integer idNguoiNhan) {
        this(loai, idHoiThoai, idNguoiGui, idNguoiNhan, null);
    }
}
