import { bannerApi } from "../../api/banner";
import { useFetch } from "../../hooks/useFetch";
import { imgSrc, onImgError } from "../../utils/image";

/** Banner trang chủ được cấu hình từ dữ liệu banner hiện hành. */
export default function HeroBanner() {
  const { data } = useFetch(() => bannerApi.chuDeHienTai(), []);
  const image = data?.trangChu?.hinhAnh;
  if (!image) return null;
  return <section className="user-event-banner" aria-label="Banner trang chủ">
    <img src={imgSrc(image)} alt="Banner sự kiện trang chủ" onError={onImgError}/>
  </section>;
}
