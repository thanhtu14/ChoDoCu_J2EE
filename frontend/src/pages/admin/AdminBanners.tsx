import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { bannerApi } from "../../api/banner";
import Icon from "../../components/common/Icon";
import MaterialIcon from "../../components/common/MaterialIcon";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { getErrorMessage } from "../../utils/error";
import { imgSrc, onImgError } from "../../utils/image";
import BannerCropEditor, { type BannerCropEditorHandle } from "../../components/admin/BannerCropEditor";

function BannerSlot({ title, imageUrl }: { title: string; imageUrl?: string | null }) {
  return <article className="admin-banner-current-slot">
    <header><strong>{title}</strong><span>{imageUrl ? "Đang áp dụng" : "Chưa có banner"}</span></header>
    <div className="admin-banner-current-image">{imageUrl
      ? <img src={imgSrc(imageUrl)} alt={`Banner ${title}`} onError={onImgError}/>
      : <p>Chưa có ảnh trong cơ sở dữ liệu</p>}</div>
  </article>;
}

export default function AdminBanners() {
  useDocumentTitle("Quản lý banner");
  const toast = useToast();
  const { data: theme, loading, error, reload } = useFetch(() => bannerApi.chuDeHienTai(), []);
  const [homeFile, setHomeFile] = useState<File | null>(null);
  const [serviceFile, setServiceFile] = useState<File | null>(null);
  const homeEditor = useRef<BannerCropEditorHandle>(null);
  const serviceEditor = useRef<BannerCropEditorHandle>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!refreshing) return;
    const timer = window.setTimeout(() => setRefreshing(false), 500);
    return () => window.clearTimeout(timer);
  }, [refreshing]);

  const apply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!homeFile || !serviceFile) {
      toast("Vui lòng chọn đủ ảnh banner trang chủ và trang dịch vụ.", "error");
      return;
    }
    const form = event.currentTarget;
    setBusy(true);
    try {
      const [homeCropped, serviceCropped] = await Promise.all([
        homeEditor.current?.exportCroppedFile(),
        serviceEditor.current?.exportCroppedFile(),
      ]);
      if (!homeCropped || !serviceCropped) throw new Error("Chưa thể xử lý ảnh. Hãy chọn lại ảnh banner.");
      const [trangChuUrl, dichVuUrl] = await Promise.all([
        bannerApi.taiAnh(homeCropped),
        bannerApi.taiAnh(serviceCropped),
      ]);
      await bannerApi.apDungChuDe({ trangChuUrl, dichVuUrl });
      setHomeFile(null);
      setServiceFile(null);
      form.reset();
      toast("Đã cập nhật đồng thời banner trang chủ và trang dịch vụ.", "ok");
      reload();
    } catch (err) {
      toast(getErrorMessage(err, "Không cập nhật được bộ banner."), "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading || refreshing) return <AdminPageSkeleton variant="banners" />;

  return <div className="admin-banners-page">
    <header className="admin-banners-heading">
      <div><div className="admin-version"><span>MARKETING &amp; DISPLAY</span><i/> Quản lý hiển thị</div><h1>Quản lý banner theo chủ đề</h1><p>Cập nhật một lần để thay đổi banner trên cả trang chủ và trang dịch vụ. Banner được giữ nguyên đến lần cập nhật tiếp theo.</p></div>
      <div className="admin-banners-actions"><Link to="/" target="_blank" rel="noreferrer" className="admin-banner-secondary">Mở trang chủ ↗</Link><Link to="/dich-vu" target="_blank" rel="noreferrer" className="admin-banner-secondary">Mở trang dịch vụ ↗</Link><button type="button" className="admin-content-refresh" onClick={() => { setRefreshing(true); reload(); }} aria-label="Làm mới dữ liệu banner" title="Làm mới dữ liệu"><MaterialIcon name="refresh" size={16}/><span>Làm mới dữ liệu</span></button></div>
    </header>

    {error && <div className="admin-banner-sample-note">Không tải được banner từ máy chủ. Vui lòng thử làm mới dữ liệu.</div>}

    <section className="admin-banner-live-section">
      <header className="admin-banner-section-heading"><div><Icon name="image" size={17}/><h2>Banner hiện đang lưu trong cơ sở dữ liệu</h2></div><small>Ảnh mới chỉ áp dụng sau khi cập nhật cả bộ</small></header>
      <div className="admin-banner-current-grid"><BannerSlot title="Trang chủ" imageUrl={theme?.trangChu?.hinhAnh}/><BannerSlot title="Trang dịch vụ" imageUrl={theme?.dichVu?.hinhAnh}/></div>
    </section>

    <section className="admin-banner-config admin-banner-theme-config">
      <header className="admin-banner-section-heading"><div><Icon name="image" size={17}/><h2>Tải lên và áp dụng chủ đề mới</h2></div><small>JPG, PNG, WEBP · tối đa 10 MB mỗi ảnh</small></header>
      <form onSubmit={apply}>
        <div className="admin-banner-theme-upload-grid">
          <BannerCropEditor ref={homeEditor} title="Banner trang chủ" file={homeFile} onFileChange={setHomeFile}/>
          <BannerCropEditor ref={serviceEditor} title="Banner trang dịch vụ" file={serviceFile} onFileChange={setServiceFile}/>
        </div>
        <p className="admin-banner-theme-note">Hai ảnh sẽ được tải lên thư mục banner của dự án. Cơ sở dữ liệu chỉ lưu URL; cập nhật hai vị trí được thực hiện trong cùng một giao dịch.</p>
        <button className="admin-banner-submit" disabled={busy}>{busy ? "Đang tải ảnh và áp dụng…" : <><Icon name="check" size={16}/> Cập nhật cả hai banner</>}</button>
      </form>
    </section>
  </div>;
}
