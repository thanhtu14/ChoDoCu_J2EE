import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { baiDangApi } from "../../api/baiDang";
import { danhMucApi } from "../../api/danhMuc";
import CategorySelect from "../../components/common/CategorySelect";
import PostQuota, { usePostQuota } from "../../components/account/PostQuota";
import Icon from "../../components/common/Icon";
import LocationFields from "../../components/common/LocationFields";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { getErrorMessage } from "../../utils/error";
import { imgSrc, onImgError } from "../../utils/image";
import type { ThuocTinhSanPham } from "../../types";

const MAX_IMAGES = 10;
/** Giới hạn cột hinhAnhBaiDang.duongDan (nvarchar(500)). */
const MAX_URL_LENGTH = 500;

/** Lý do đường dẫn ảnh không dùng được, hoặc null nếu hợp lệ. */
function urlProblem(u: string): string | null {
  if (/^data:/i.test(u))
    return "đây là ảnh nhúng (data:...), không phải đường dẫn. Hãy mở ảnh ở tab mới rồi sao chép địa chỉ trên thanh trình duyệt.";
  if (!/^https?:\/\/\S+$/i.test(u)) return "đường dẫn phải bắt đầu bằng http:// hoặc https://.";
  if (u.length > MAX_URL_LENGTH)
    return `đường dẫn quá dài (${u.length} ký tự, tối đa ${MAX_URL_LENGTH}). Hãy dùng link ảnh trực tiếp, ngắn hơn.`;
  return null;
}

export default function PostCreate() {
  useDocumentTitle("Đăng tin");
  const navigate = useNavigate();
  const toast = useToast();
  const tree = useFetch(() => danhMucApi.cay(), []);
  const quota = usePostQuota();
  const hetLuot = quota.data?.luotDang === 0;

  const [tieuDe, setTieuDe] = useState("");
  const [tenSanPham, setTenSanPham] = useState("");
  const [giaTien, setGiaTien] = useState("");
  const [idDanhMuc, setIdDanhMuc] = useState<number | undefined>();
  const [idThanhPho, setIdThanhPho] = useState<number | undefined>();
  const [idPhuongXa, setIdPhuongXa] = useState<number | undefined>();
  const [diaChi, setDiaChi] = useState("");
  const [diaChiTuSua, setDiaChiTuSua] = useState(false);
  const [diaChiChiTiet, setDiaChiChiTiet] = useState("");
  const [noiDung, setNoiDung] = useState("");
  const [moTa, setMoTa] = useState("");
  const [urls, setUrls] = useState<string[]>([""]);
  // Thuộc tính sản phẩm đổi theo danh mục đã chọn.
  const attrs = useFetch(
    () => (idDanhMuc ? danhMucApi.thuocTinh(idDanhMuc) : Promise.resolve([] as ThuocTinhSanPham[])),
    [idDanhMuc],
  );
  const [attrValues, setAttrValues] = useState<Record<number, string>>({});
  const setAttr = (id: number, value: string) => setAttrValues((cur) => ({ ...cur, [id]: value }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onLocation = (v: {
    idThanhPho?: number;
    idPhuongXa?: number;
    tenThanhPho?: string;
    tenPhuongXa?: string;
  }) => {
    setIdThanhPho(v.idThanhPho);
    setIdPhuongXa(v.idPhuongXa);
    // Tự điền "Khu vực" từ lựa chọn, trừ khi người dùng đã tự gõ.
    if (!diaChiTuSua)
      setDiaChi([v.tenPhuongXa, v.tenThanhPho].filter(Boolean).join(", "));
  };

  const setUrl = (i: number, value: string) =>
    setUrls((cur) => cur.map((u, idx) => (idx === i ? value : u)));
  const removeUrl = (i: number) =>
    setUrls((cur) => (cur.length === 1 ? [""] : cur.filter((_, idx) => idx !== i)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const urlAnhs = urls.map((u) => u.trim()).filter(Boolean);
    const gia = Number(giaTien);
    if (hetLuot) return setError("Bạn đã hết lượt đăng tin. Hãy mua gói dịch vụ để có thêm lượt.");
    if (!idDanhMuc) return setError("Hãy chọn danh mục.");
    if (!idThanhPho) return setError("Hãy chọn thành phố.");
    const thuocTinhs = (attrs.data ?? [])
      .map((t) => ({ t, giaTri: (attrValues[t.id] ?? "").trim() }))
      .filter(({ giaTri }) => giaTri !== "");
    const thieu = (attrs.data ?? []).find((t) => t.batBuoc && !(attrValues[t.id] ?? "").trim());
    if (thieu) return setError(`Vui lòng nhập "${thieu.tenThuocTinh}".`);
    if (!Number.isFinite(gia) || gia < 0) return setError("Giá không hợp lệ.");
    if (urlAnhs.length < 1 || urlAnhs.length > MAX_IMAGES)
      return setError(`Mỗi tin cần từ 1 đến ${MAX_IMAGES} ảnh.`);
    const badIndex = urlAnhs.findIndex((u) => urlProblem(u));
    if (badIndex >= 0) return setError(`Ảnh ${badIndex + 1}: ${urlProblem(urlAnhs[badIndex])}`);

    setBusy(true);
    try {
      await baiDangApi.tao({
        tieuDe: tieuDe.trim(),
        noiDung: noiDung.trim(),
        tenSanPham: tenSanPham.trim(),
        giaTien: gia,
        moTa: moTa.trim() || noiDung.trim(),
        idDanhMuc,
        idThanhPho,
        idPhuongXa: idPhuongXa ?? null,
        diaChi: diaChi.trim(),
        diaChiChiTiet: diaChiChiTiet.trim(),
        urlAnhs: urlAnhs,
        thuocTinhs: thuocTinhs.map(({ t, giaTri }) => ({ idThuocTinh: t.id, giaTri })),
      });
      toast("Đã gửi tin. Tin sẽ hiện sau khi quản trị viên duyệt.", "ok");
      // Tin chờ duyệt chưa xem công khai được: đưa về trang quản lý tin của tôi.
      navigate("/tai-khoan/quan-ly-tin");
    } catch (err) {
      setError(getErrorMessage(err, "Chưa đăng được tin."));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form
        className="post-create-form"
        onSubmit={submit}
      >
        <PostQuota luotDang={quota.data?.luotDang} luotDay={quota.data?.luotDay} loading={quota.loading} />

        {error && (
          <div
            className="alert"
            role="alert"
          >
            {error}
          </div>
        )}

        <section className="post-create-category">
          <span className="post-create-category-icon"><Icon name="tag" size={17} /></span>
          <div><small>Danh mục đăng tin</small><strong>{idDanhMuc ? "Đã chọn danh mục" : "Chọn danh mục sản phẩm"}</strong></div>
          <span className="post-create-step">Bước 2/2</span>
          <button type="button" onClick={() => document.getElementById("dm")?.focus()}>Thay đổi <Icon name="right" size={14} /></button>
        </section>

        <section className="post-create-section">
          <h2><Icon name="grid" size={17} /> Thông tin chi tiết</h2>
          <div className="post-create-grid">
            <div className="field span-2">
              <label htmlFor="td">Tiêu đề tin</label>
              <input
                id="td"
                type="text"
                required
                maxLength={70}
                value={tieuDe}
                onChange={(e) => setTieuDe(e.target.value)}
                placeholder="iPhone 12 64GB, pin 89%, còn bảo hành"
              />
            </div>
            <div className="field">
              <label htmlFor="tsp">Tên sản phẩm</label>
              <input
                id="tsp"
                type="text"
                required
                maxLength={255}
                value={tenSanPham}
                onChange={(e) => setTenSanPham(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="dm">Danh mục <em>*</em></label>
              <CategorySelect
                id="dm"
                required
                tree={tree.data ?? []}
                value={idDanhMuc}
                onChange={(id) => {
                  setIdDanhMuc(id);
                  setAttrValues({});
                }}
                placeholder="Chọn danh mục"
              />
            </div>
            <div className="field">
              <label htmlFor="nd">Mô tả chi tiết <em>*</em></label>
              <textarea
                id="nd"
                required
                value={noiDung}
                onChange={(e) => setNoiDung(e.target.value)}
                placeholder="Tình trạng, thời gian sử dụng, phụ kiện kèm theo, lý do bán…"
              />
            </div>
            <div className="field span-2">
              <label htmlFor="mt">Ghi chú thêm về sản phẩm</label>
              <textarea
                id="mt"
                style={{ minHeight: 70 }}
                value={moTa}
                onChange={(e) => setMoTa(e.target.value)}
              />
              <span className="hint">
                Không bắt buộc. Để trống thì dùng luôn phần mô tả ở trên.
              </span>
            </div>
          </div>
        </section>

        {idDanhMuc && (attrs.loading || (attrs.data?.length ?? 0) > 0) && (
          <section className="post-create-section">
            <h2><Icon name="grid" size={17} /> Thông số sản phẩm</h2>
            {attrs.loading ? (
              <p className="hint">Đang tải thuộc tính của danh mục…</p>
            ) : (
              <div className="post-create-grid">
                {(attrs.data ?? []).map((t) => {
                  const id = `tt-${t.id}`;
                  const value = attrValues[t.id] ?? "";
                  if (t.kieuDuLieu === "Boolean")
                    return (
                      <label key={t.id} className="check">
                        <input
                          type="checkbox"
                          checked={value === "true"}
                          onChange={(e) => setAttr(t.id, e.target.checked ? "true" : "false")}
                        />
                        {t.tenThuocTinh}
                      </label>
                    );
                  return (
                    <div className="field" key={t.id}>
                      <label htmlFor={id}>
                        {t.tenThuocTinh} {t.batBuoc && <em>*</em>}
                      </label>
                      {t.kieuDuLieu === "Select" && t.luaChon.length > 0 ? (
                        <select id={id} required={t.batBuoc} value={value} onChange={(e) => setAttr(t.id, e.target.value)}>
                          <option value="">Chọn {t.tenThuocTinh.toLowerCase()}</option>
                          {t.luaChon.map((o) => (
                            <option key={o} value={o}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={id}
                          type={t.kieuDuLieu === "Number" ? "number" : "text"}
                          min={t.kieuDuLieu === "Number" ? 0 : undefined}
                          maxLength={t.kieuDuLieu === "Number" ? undefined : 255}
                          required={t.batBuoc}
                          value={value}
                          onChange={(e) => setAttr(t.id, e.target.value)}
                          placeholder={`Nhập ${t.tenThuocTinh.toLowerCase()}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <section className="post-create-section">
          <h2><Icon name="tag" size={17} /> Giá bán mong muốn (VNĐ) <em>*</em></h2>
          <div className="post-price-entry"><div className="field"><label htmlFor="gia">Nhập mức giá (VNĐ)</label><input id="gia" type="number" required min={0} step={1000} value={giaTien} onChange={(e) => setGiaTien(e.target.value)} placeholder="Nhập giá bán" /></div><p>Mức giá có thể trao đổi trực tiếp với người mua.</p></div>
        </section>

        <section className="post-create-section">
          <h2><Icon name="pin" size={17} /> Địa chỉ &amp; Thông tin liên hệ</h2>
          <div className="post-create-grid">
            <LocationFields
              idThanhPho={idThanhPho}
              idPhuongXa={idPhuongXa}
              onChange={onLocation}
              cityPlaceholder="Chọn thành phố"
              required
            />
            <div className="field">
              <label htmlFor="dc">Khu vực hiển thị</label>
              <input
                id="dc"
                type="text"
                required
                maxLength={255}
                value={diaChi}
                onChange={(e) => {
                  setDiaChi(e.target.value);
                  setDiaChiTuSua(true);
                }}
                placeholder="Phường Bến Nghé, Hồ Chí Minh"
              />
            </div>
            <div className="field">
              <label htmlFor="dct">Địa chỉ cụ thể</label>
              <input
                id="dct"
                type="text"
                required
                maxLength={255}
                value={diaChiChiTiet}
                onChange={(e) => setDiaChiChiTiet(e.target.value)}
                placeholder="Số nhà, tên đường"
              />
            </div>
          </div>
          <div className="post-contact-note"><span><Icon name="chat" size={17} /></span><div><small>Thông tin liên hệ</small><strong>Điện thoại liên hệ của bạn</strong></div><label><input type="checkbox" defaultChecked /> Cho phép nhắn tin qua Chợ</label></div>
        </section>

        <section className="post-create-section post-images-section">
          <div>
            <h2 style={{ fontSize: "1.15rem" }}>Ảnh sản phẩm</h2>
            <p className="hint">
              Dán đường dẫn ảnh (tối đa {MAX_IMAGES}). Ảnh đầu tiên là ảnh đại diện. Hệ
              thống chưa hỗ trợ tải ảnh trực tiếp từ máy.
            </p>
          </div>
          <div className="img-list">
            {urls.map((u, i) => (
              <div
                className="img-row"
                key={i}
              >
                <img
                  src={imgSrc(u.trim() || null)}
                  alt=""
                  onError={onImgError}
                />
                <input
                  type="url"
                  aria-label={`Đường dẫn ảnh ${i + 1}`}
                  value={u}
                  onChange={(e) => setUrl(i, e.target.value)}
                  placeholder="https://…/anh.jpg"
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Xoá ảnh ${i + 1}`}
                  onClick={() => removeUrl(i)}
                >
                  <Icon
                    name="trash"
                    size={18}
                  />
                </button>
              </div>
            ))}
          </div>
          <div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={urls.length >= MAX_IMAGES}
              onClick={() => setUrls((c) => [...c, ""])}
            >
              <Icon
                name="plus"
                size={16}
              />{" "}
              Thêm ảnh
            </button>
          </div>
        </section>

        <div className="post-create-submit">
          <button
            className="btn"
            disabled={busy || hetLuot}
          >
            {busy ? "Đang gửi…" : hetLuot ? "Hết lượt đăng tin" : "Đăng tin ngay"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => navigate(-1)}
          >
            Quay về
          </button>
        </div>
        <p className="post-create-terms">Bằng việc đăng tin, bạn đồng ý với <a href="#quy-che">Quy chế hoạt động</a> và <a href="#dieu-khoan">Điều khoản bảo mật</a> của Chợ Đồ Cũ.</p>
      </form>
    </>
  );
}
