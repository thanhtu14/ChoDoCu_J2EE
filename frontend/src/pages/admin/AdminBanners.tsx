import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { bannerApi } from "../../api/banner";
import Icon from "../../components/common/Icon";
import { Empty } from "../../components/common/State";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { getErrorMessage } from "../../utils/error";
import { imgSrc, onImgError } from "../../utils/image";
import { adminBannersSample } from "../../data/adminBannersSample";
import type { Banner } from "../../types";

const formats = ["JPG", "PNG", "WEBP"];

export default function AdminBanners() {
  useDocumentTitle("Quản lý banner");
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => bannerApi.danhSach(), []);
  const [url, setUrl] = useState("");
  const [pos, setPos] = useState("TrangChu");
  const [description, setDescription] = useState("Mua bán đồ cũ thông minh, tiết kiệm");
  const [link, setLink] = useState("https://chodocu.vn/");
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [hiddenSampleIds, setHiddenSampleIds] = useState<number[]>([]);
  const [localBanners, setLocalBanners] = useState<Banner[]>([]);

  const banners = useMemo(() => {
    if (data?.length) return data;
    if (localBanners.length) return localBanners;
    return [...adminBannersSample.filter((banner) => !hiddenSampleIds.includes(banner.id)), ...localBanners];
  }, [data, localBanners, hiddenSampleIds]);
  const selected = banners.find((banner) => banner.id === selectedId) ?? banners[0];

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await bannerApi.tao({ hinhAnh: url.trim(), viTri: pos.trim() || null });
      setLocalBanners((current) => [...current, created]);
      setSelectedId(created.id);
      toast("Đã thêm banner.", "ok");
      setUrl("");
      reload();
    } catch (err) {
      toast(getErrorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (banner: Banner) => {
    if (!banner.hinhAnh) {
      setLocalBanners((current) => current.filter((item) => item.id !== banner.id));
      setHiddenSampleIds((current) => [...new Set([...current, banner.id])]);
      setSelectedId(null);
      toast("Đã bỏ banner xem trước.", "ok");
      return;
    }
    if (!window.confirm("Xoá banner này?")) return;
    setRemovingId(banner.id);
    try {
      await bannerApi.xoa(banner.id);
      toast("Đã xoá banner.", "ok");
      reload();
    } catch (err) {
      toast(getErrorMessage(err), "error");
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) return <AdminPageSkeleton variant="banners" />;

  return <div className="admin-banners-page">
    <header className="admin-banners-heading">
      <div><div className="admin-version"><span>MARKETING &amp; DISPLAY</span><i/> Quản lý hiển thị</div><h1>Quản lý banner trang chủ</h1><p>Tùy chỉnh hình ảnh quảng cáo, sắp xếp thứ tự hiển thị và theo dõi hiệu quả trên trang chủ Chợ Đồ Cũ.</p></div>
      <div className="admin-banners-actions"><Link to="/" target="_blank" className="admin-banner-secondary"><Icon name="search" size={15}/> Xem trực tiếp trên sàn</Link><button type="button" className="admin-banner-primary" onClick={() => document.getElementById("admin-banner-url")?.focus()}><Icon name="plus" size={16}/> Thêm banner mới</button><button type="button" className="admin-content-refresh" onClick={reload} aria-label="Làm mới dữ liệu banner" title="Làm mới dữ liệu"><Icon name="refresh" size={16}/><span>Làm mới dữ liệu</span></button></div>
    </header>

    {error && !data?.length && <div className="admin-banner-sample-note">Đang hiển thị dữ liệu mẫu vì chưa tải được danh sách từ máy chủ.</div>}

    <section className="admin-banner-live-section">
      <header className="admin-banner-section-heading"><div><Icon name="image" size={17}/><h2>Banner đang hiển thị trực tiếp (Live Preview)</h2></div><small>Tỷ lệ chuẩn responsive: 1200 × 380 px</small></header>
      <div className={`admin-banner-preview ${selected?.hinhAnh ? "has-image" : ""}`} style={selected?.hinhAnh ? { backgroundImage: `linear-gradient(90deg,#15191bd9 0%,#15191b99 48%,#15191b05 100%),url("${imgSrc(selected.hinhAnh)}")` } : undefined}>
        <div className="admin-banner-preview-top"><span>✦　SIEU SALE THANH LÝ THÁNG 11</span><small>● Vị trí #{selected?.id ?? 1} (Top Slider)</small></div>
        <div className="admin-banner-preview-copy"><small>ĐỒ CŨ TỐT · GIÁ HỢP LÝ</small><h2>{description || "Đại tiệc thanh lý đồ cũ"}</h2><p>Mua bán đồ cũ thông minh, tiết kiệm ngay hôm nay tại Chợ Đồ Cũ</p><a href={link || "#"} target="_blank" rel="noreferrer">Khám phá ngay　›</a></div>
        <div className="admin-banner-promo promo-one">GIẢM<br/><b>60%</b></div><div className="admin-banner-promo promo-two">ƯU ĐÃI<br/><b>45%</b></div>
        <div className="admin-banner-preview-controls"><span className={enabled ? "is-on" : "is-off"}>● Đang hiển thị ({enabled ? "Active" : "Paused"})</span><button type="button" role="switch" aria-checked={enabled} className={`admin-banner-toggle ${enabled ? "is-on" : ""}`} onClick={() => setEnabled((value) => !value)}><i/></button><span className="admin-banner-control-spacer"/><button type="button" onClick={() => toast("Chọn banner để thay đổi hình ảnh.", "info")}><Icon name="image" size={14}/> Thay đổi hình ảnh</button><button type="button" onClick={() => document.getElementById("admin-banner-url")?.focus()}><Icon name="edit" size={14}/> Chỉnh sửa liên kết</button></div>
      </div>
    </section>

    <section className="admin-banner-metrics" aria-label="Hiệu quả banner"><article><span>Lượt hiển thị (Impressions)</span><strong>125.400</strong><small>+12,5% so với tháng trước</small></article><article><span>Lượt click thực tế</span><strong>10.280</strong><small>8,2% tỷ lệ nhấp</small></article><article><span>Tỷ lệ tương tác CTR</span><strong>8,2% <small>↗ +1,4%</small></strong><small>Hiệu suất tốt</small></article><article><span>Thời gian hiển thị</span><strong>Còn 10 ngày</strong><small>Đến ngày 30/11/2026</small></article></section>

    <div className="admin-banner-workspace">
      <section className="admin-banner-config"><header className="admin-banner-section-heading"><div><Icon name="image" size={17}/><h2>Cấu hình &amp; Tải lên Banner mới</h2></div><small>Tự động đồng bộ Web</small></header>
        <form onSubmit={add}>
          <div className="admin-banner-upload"><span className="admin-banner-upload-icon"><Icon name="image" size={19}/></span><strong>Thêm ảnh banner bằng đường dẫn URL</strong><small>Định dạng khuyến nghị: JPG, PNG, WEBP · Tỷ lệ 1200×380px</small><span className="admin-banner-format-list">{formats.map((format) => <i key={format}>{format}</i>)}</span></div>
          <label className="admin-banner-field">Đường dẫn ảnh banner<input type="url" id="admin-banner-url" required value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/banner.jpg"/></label>
          <label className="admin-banner-field">Tiêu đề quảng cáo / Chiến dịch <small>{description.length}/100 ký tự</small><input maxLength={100} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Nhập tiêu đề banner"/></label>
          <label className="admin-banner-field">Liên kết đích (Click URL / Chuyển hướng)<input type="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://chodocu.vn/..."/></label>
          <div className="admin-banner-fields-row"><label className="admin-banner-field">Thứ tự Slider trang chủ<select value={pos} onChange={(event) => setPos(event.target.value)}><option value="TrangChu">Vị trí số 1 (Banner chính mở đầu)</option><option value="TrangChu-2">Vị trí số 2</option><option value="TrangChu-3">Vị trí số 3</option><option value="TrangChu-4">Vị trí số 4</option></select></label><label className="admin-banner-field">Thời gian tự tắt (Autoplay)<select defaultValue="7"><option value="5">5 giây</option><option value="7">7 giây</option><option value="10">10 giây</option></select></label></div>
          <div className="admin-banner-fields-row"><label className="admin-banner-field">Lịch phát bắt đầu<input type="date" defaultValue="2026-11-01"/></label><label className="admin-banner-field">Đến hết ngày<input type="date" defaultValue="2026-11-30"/></label></div>
          <div className="admin-banner-ready">✓　Sẵn sàng áp dụng cho 250K+ người dùng</div><button className="admin-banner-submit" disabled={busy}>{busy ? "Đang tải lên…" : <><Icon name="check" size={16}/> Cập nhật &amp; Áp dụng ngay</>}</button>
        </form>
      </section>
      <section className="admin-banner-slider"><header className="admin-banner-section-heading"><div><Icon name="grid" size={17}/><h2>Thứ tự các banner slider</h2></div><small>Kéo hoặc dùng mũi tên để sắp xếp</small></header>
        <div className="admin-banner-slides">{banners.map((banner, index) => <article key={banner.id} className={selected?.id === banner.id ? "is-selected" : ""} onClick={() => setSelectedId(banner.id)}><b className="admin-banner-slide-order">↕{index + 1}</b><div className={`admin-banner-thumb banner-thumb-${index % 4}`}>{banner.hinhAnh && <img src={imgSrc(banner.hinhAnh)} alt="" onError={onImgError}/>}<span>{index === 0 ? "ĐẠI TIỆC THANH LÝ" : index === 1 ? "GÓI VIP NGƯỜI BÁN" : index === 2 ? "CẢNH BÁO LỪA ĐẢO" : "ĐỒ GIA DỤNG TỐT"}</span></div><div className="admin-banner-slide-info"><strong>{banner.viTri ?? `Banner vị trí ${index + 1}`}</strong><small>Đã cập nhật · {banner.ngaySua ? new Date(banner.ngaySua).toLocaleDateString("vi-VN") : "14/11/2026"}</small></div><span className="admin-banner-live-dot" title="Đang hoạt động"/><button type="button" aria-label={`Chỉnh sửa banner ${banner.id}`} onClick={(event) => { event.stopPropagation(); setSelectedId(banner.id); toast("Banner đã được chọn để xem trước.", "info"); }}><Icon name="edit" size={14}/></button><button type="button" aria-label={`Xóa banner ${banner.id}`} disabled={removingId === banner.id} onClick={(event) => { event.stopPropagation(); void remove(banner); }}><Icon name="trash" size={14}/></button></article>)}{!banners.length && <Empty title="Chưa có banner"/>}</div>
        <aside className="admin-banner-tip"><Icon name="flag" size={16}/><span><strong>Khuyến nghị tối đa 5 banner đang hoạt động</strong><small>Banner có thể được tự động xoay vòng trên trang chủ để người dùng trải nghiệm tốt hơn.</small></span></aside>
      </section>
    </div>
  </div>;
}
