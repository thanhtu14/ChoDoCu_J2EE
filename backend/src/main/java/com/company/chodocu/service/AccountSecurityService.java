package com.company.chodocu.service;

import com.company.chodocu.dto.account.*;
import com.company.chodocu.dto.auth.*;
import com.company.chodocu.entity.MaXacThuc;
import com.company.chodocu.entity.NguoiDung;
import com.company.chodocu.enums.TrangThaiNguoiDung;
import com.company.chodocu.repository.MaXacThucRepository;
import com.company.chodocu.repository.NguoiDungRepository;
import com.company.chodocu.repository.ThanhPhoRepository;
import com.company.chodocu.repository.PhuongXaRepository;
import com.company.chodocu.mapper.NguoiDungMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.*;

@Service
public class AccountSecurityService {
    private static final String PHONE="DOI_SO_DIEN_THOAI", RESET="DAT_LAI_MAT_KHAU";
    private static final SecureRandom RANDOM=new SecureRandom();
    private final NguoiDungRepository users; private final MaXacThucRepository tokens; private final PasswordEncoder encoder;
    private final EmailService email; private final byte[] key;
    private final NguoiDungMapper nguoiDungMapper;
    private final ThanhPhoRepository thanhPhos; private final PhuongXaRepository phuongXas;
    public record MonthlyCount(String month, long count) {}
    public record UserDashboard(long activeUsers, long currentPeriod, long previousPeriod, double changePercent) {}
    public AccountSecurityService(NguoiDungRepository users,MaXacThucRepository tokens,PasswordEncoder encoder,EmailService email,NguoiDungMapper nguoiDungMapper,ThanhPhoRepository thanhPhos,PhuongXaRepository phuongXas,@Value("${app.jwt.key}") String key){
        this.users=users;this.tokens=tokens;this.encoder=encoder;this.email=email;this.nguoiDungMapper=nguoiDungMapper;this.key=key.getBytes(StandardCharsets.UTF_8);
        this.thanhPhos=thanhPhos;this.phuongXas=phuongXas;
    }

    @Transactional(readOnly=true)
    public UserDashboard dashboardQuanTri(LocalDate from, LocalDate to){
        LocalDate today=LocalDate.now();
        LocalDate startDate=from==null?today.with(java.time.DayOfWeek.MONDAY):from;
        LocalDate endDate=to==null?startDate.plusDays(6):to;
        LocalDate endExclusive=endDate.plusDays(1);
        if(!endExclusive.isAfter(startDate)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Khoảng thời gian không hợp lệ.");
        long periodDays=java.time.temporal.ChronoUnit.DAYS.between(startDate,endExclusive);
        LocalDateTime start=startDate.atStartOfDay(), end=endExclusive.atStartOfDay();
        LocalDateTime previous;
        if (startDate.getMonthValue()==1 && startDate.getDayOfMonth()==1 && endDate.getMonthValue()==12 && endDate.getDayOfMonth()==31)
            previous=start.minusYears(1);
        else if (startDate.getDayOfMonth()==1 && endDate.plusDays(1).getDayOfMonth()==1)
            previous=start.minusMonths(1);
        else previous=start.minusDays(periodDays);
        long current=users.countActiveUsersBetween(start,end), before=users.countActiveUsersBetween(previous,start);
        return new UserDashboard(users.countActiveUsers(),current,before,before==0?(current==0?0:100):Math.round((current-before)*1000.0/before)/10.0);
    }
    @Transactional(readOnly=true)
    public List<MonthlyCount> bieuDoDangKy(int months){
        int span=Math.min(Math.max(months,1),36); LocalDateTime now=LocalDateTime.now();
        LocalDateTime first=now.toLocalDate().withDayOfMonth(1).atStartOfDay().minusMonths(span-1L);
        Map<String,Long> counts=new HashMap<>();
        for(Object[] row:users.countRegistrationsByMonth(first,now.plusNanos(1))){String key=String.format("%04d-%02d",((Number)row[0]).intValue(),((Number)row[1]).intValue());counts.put(key,((Number)row[2]).longValue());}
        List<MonthlyCount> result=new ArrayList<>(); for(int i=0;i<span;i++){var d=first.plusMonths(i);String key=String.format("%04d-%02d",d.getYear(),d.getMonthValue());result.add(new MonthlyCount(key,counts.getOrDefault(key,0L)));}return result;
    }

    @Transactional
    public void yeuCauDoiSo(Integer userId,YeuCauDoiSoDienThoaiRequest r){
        NguoiDung user=layUser(userId); String phone=chuanHoaSo(r.soDienThoaiMoi());
        batBuocHoatDong(user);
        if(user.getEmail()==null||user.getEmail().isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Tài khoản chưa có email để nhận mã.");
        if(phone.equals(user.getSoDienThoai())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Số điện thoại mới trùng với số hiện tại.");
        if(users.existsBySoDienThoai(phone)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Số điện thoại đã được sử dụng.");
        var previous=tokens.tim(userId,PHONE);
        if(previous.isPresent() && previous.get().getNgayTao().plusSeconds(60).isAfter(Instant.now())) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Vui lòng đợi 60 giây trước khi gửi lại mã.");
        String code=String.format("%06d",RANDOM.nextInt(1_000_000));
        MaXacThuc token=previous.orElseGet(()->MaXacThuc.moi(userId,PHONE));
        token.capNhat(hash(userId,PHONE,code),phone,Instant.now(),Instant.now().plus(Duration.ofMinutes(10)));
        token=tokens.save(token);
        try { email.guiMaDoiSo(user.getEmail(),user.getHoTen(),phone,code); }
        catch(RuntimeException ex){ tokens.delete(token); throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Chưa gửi được email xác nhận. Vui lòng thử lại sau."); }
    }

    @Transactional(readOnly=true)
    public HoSoNguoiDungResponse hoSo(Integer userId){
        NguoiDung user=layUser(userId);
        return nguoiDungMapper.toHoSo(user);
    }

    @Transactional
    public HoSoNguoiDungResponse capNhatHoSo(Integer userId, CapNhatHoSoRequest request){
        NguoiDung user=layUser(userId);
        String phone=request.soDienThoai()==null?null:request.soDienThoai().trim();
        if(!user.coSoDienThoai()&&phone!=null&&!phone.isBlank()){
            if(users.existsBySoDienThoai(phone)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Số điện thoại đã được sử dụng.");
            user.setSoDienThoai(phone);
        }
        if(request.idThanhPho()==null){
            user.setThanhPho(null);
            user.setPhuongXa(null);
        } else {
            var city=thanhPhos.findById(request.idThanhPho()).orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Thành phố không tồn tại."));
            user.setThanhPho(city);
            if(request.idPhuongXa()==null) user.setPhuongXa(null);
            else {
                var ward=phuongXas.findById(request.idPhuongXa()).orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Phường xã không tồn tại."));
                if(!ward.getThanhPho().getId().equals(city.getId())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Phường xã không thuộc thành phố đã chọn.");
                user.setPhuongXa(ward);
            }
        }
        user.setHoTen(request.hoTen().trim());
        if(request.ngaySinh()!=null) user.setNgaySinh(request.ngaySinh());
        if(request.gioiTinh()!=null&&!request.gioiTinh().isBlank()) user.setGioiTinh(request.gioiTinh().trim());
        if(request.anhNguoiDung()!=null) user.setAnhNguoiDung(request.anhNguoiDung().isBlank()?null:request.anhNguoiDung().trim());
        users.save(user);
        return nguoiDungMapper.toHoSo(user);
    }

    @Transactional
    public NguoiDung xacNhanDoiSo(Integer userId,XacNhanDoiSoDienThoaiRequest r){
        String phone=chuanHoaSo(r.soDienThoaiMoi()); MaXacThuc token=tokens.tim(userId,PHONE).orElseThrow(()->maKhongHopLe());
        if(token.getNgayHetHan().isBefore(Instant.now())||!phone.equals(token.getDuLieu())) throw maKhongHopLe();
        if(!MessageDigest.isEqual(token.getMaHash().getBytes(StandardCharsets.UTF_8),hash(userId,PHONE,r.maXacNhan()).getBytes(StandardCharsets.UTF_8))){
            token.tangSoLanSai();
            if(token.getSoLanSai()>=5)tokens.delete(token);else tokens.save(token);
            return null;
        }
        NguoiDung user=layUser(userId);
        batBuocHoatDong(user);
        if(users.existsBySoDienThoai(phone)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Số điện thoại đã được sử dụng.");
        user.setSoDienThoai(phone); users.save(user); tokens.delete(token); return user;
    }

    @Transactional
    public void doiMatKhau(Integer userId,DoiMatKhauRequest r){
        NguoiDung user=layUser(userId);
        batBuocHoatDong(user);
        if(user.getMatKhauHash()==null||!encoder.matches(r.matKhauCu(),user.getMatKhauHash())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mật khẩu hiện tại không đúng.");
        if(r.matKhauCu().equals(r.matKhauMoi())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mật khẩu mới phải khác mật khẩu hiện tại.");
        user.setMatKhauHash(encoder.encode(r.matKhauMoi())); users.save(user);
    }

    @Transactional
    public void quenMatKhau(QuenMatKhauRequest r){
        var found=users.findByEmailIgnoreCase(r.email().trim()); if(found.isEmpty()||found.get().getTrangThai()!=TrangThaiNguoiDung.HOAT_DONG) return;
        NguoiDung user=found.get(); String raw=java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes(32));
        var previous=tokens.tim(user.getId(),RESET);
        if(previous.isPresent()&&previous.get().getNgayTao().plusSeconds(60).isAfter(Instant.now()))return;
        MaXacThuc token=previous.orElseGet(()->MaXacThuc.moi(user.getId(),RESET));
        token.capNhat(hash(user.getId(),RESET,raw),null,Instant.now(),Instant.now().plus(Duration.ofMinutes(30)));
        token=tokens.save(token);
        try {email.guiLienKetDatLaiMatKhau(user.getEmail(),user.getHoTen(),raw);}
        catch(RuntimeException ex){tokens.delete(token); /* Always return the same result to avoid disclosing registered emails. */}
    }

    @Transactional
    public void datLaiMatKhau(DatLaiMatKhauRequest r){
        NguoiDung user=users.findByEmailIgnoreCase(r.email().trim()).orElseThrow(()->resetTokenInvalid());
        if(user.getTrangThai()!=TrangThaiNguoiDung.HOAT_DONG)throw resetTokenInvalid();
        MaXacThuc token=tokens.tim(user.getId(),RESET).orElseThrow(()->resetTokenInvalid());
        if(token.getNgayHetHan().isBefore(Instant.now())||!MessageDigest.isEqual(token.getMaHash().getBytes(StandardCharsets.UTF_8),hash(user.getId(),RESET,r.token()).getBytes(StandardCharsets.UTF_8))) throw resetTokenInvalid();
        user.setMatKhauHash(encoder.encode(r.matKhauMoi()));users.save(user);tokens.delete(token);
    }

    private NguoiDung layUser(Integer id){return users.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Không tìm thấy người dùng."));}
    private static void batBuocHoatDong(NguoiDung user){if(user.getTrangThai()!=TrangThaiNguoiDung.HOAT_DONG)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Tài khoản đã bị khóa.");}
    private String hash(Integer userId,String purpose,String raw){
        try {var mac=javax.crypto.Mac.getInstance("HmacSHA256");mac.init(new javax.crypto.spec.SecretKeySpec(key,"HmacSHA256"));return HexFormat.of().formatHex(mac.doFinal((userId+":"+purpose+":"+raw).getBytes(StandardCharsets.UTF_8)));}
        catch(java.security.GeneralSecurityException ex){throw new IllegalStateException(ex);}
    }
    private static byte[] randomBytes(int n){byte[] b=new byte[n];RANDOM.nextBytes(b);return b;}
    private static String chuanHoaSo(String value){String phone=value==null?"":value.replaceAll("\\s","").trim();if(!phone.matches("^(0|\\+84)\\d{9}$"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Số điện thoại không hợp lệ.");return phone;}
    private static ResponseStatusException maKhongHopLe(){return new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mã xác nhận không đúng hoặc đã hết hạn.");}
    private static ResponseStatusException resetTokenInvalid(){return new ResponseStatusException(HttpStatus.BAD_REQUEST,"Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.");}
}
