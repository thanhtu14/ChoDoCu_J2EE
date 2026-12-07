package com.company.chodocu.dto.baidang;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record TaoBaiDangRequest(
        @NotBlank @Size(max = 70, message = "Tiêu đề tối đa 70 ký tự.") String tieuDe,
        @NotBlank String noiDung,
        @NotBlank @Size(max = 255) String tenSanPham,
        @NotNull @DecimalMin(value = "0", message = "Giá không hợp lệ.") BigDecimal giaTien,
        @Size(max = 1500, message = "Ghi chú tối đa 1500 ký tự.") String moTa,
        @NotNull Integer idDanhMuc,
        @NotNull Integer idThanhPho,
        Integer idPhuongXa,
        @NotBlank @Size(max = 255) String diaChi,
        @NotBlank @Size(max = 255) String diaChiChiTiet,
        @NotEmpty(message = "Mỗi tin cần ít nhất 1 ảnh.") @Size(max = 10, message = "Tối đa 10 ảnh.") List<@NotBlank(message = "Đường dẫn ảnh không được để trống.")
             @Size(max = 500, message = "Đường dẫn ảnh quá dài (tối đa 500 ký tự). Hãy dùng link ảnh trực tiếp, ngắn hơn.")
             @Pattern(regexp = "(?i)^https?://\\S+$", message = "Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://.")
             String> urlAnhs,
        List<@Valid GiaTriThuocTinh> thuocTinhs) {

    public record GiaTriThuocTinh(@NotNull Integer idThuocTinh, @Size(max = 255) String giaTri) { }
}
