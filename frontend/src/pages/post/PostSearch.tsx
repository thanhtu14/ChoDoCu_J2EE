import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { baiDangApi } from "../../api/baiDang";
import { danhMucApi } from "../../api/danhMuc";
import { diaChiApi } from "../../api/diaChi";
import { timKiemApi } from "../../api/timKiem";
import CategorySelect from "../../components/common/CategorySelect";
import Icon from "../../components/common/Icon";
import LocationFields from "../../components/common/LocationFields";
import MaterialIcon from "../../components/common/MaterialIcon";
import Pagination from "../../components/common/Pagination";
import PostCard from "../../components/common/PostCard";
import { Empty, ErrorBox, Spinner } from "../../components/common/State";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { useSearchSuggestions } from "../../hooks/useSearchSuggestions";
import { getErrorMessage } from "../../utils/error";
import { formatPrice } from "../../utils/format";
import type { DanhMuc, SapXepBaiDang } from "../../types";

const PAGE_SIZE = 12;

const SORTS: { value: SapXepBaiDang; label: string; needKeyword?: boolean }[] = [
  { value: "phuHop", label: "Phù hợp nhất", needKeyword: true },
  { value: "uuTien", label: "Tin nổi bật" },
  { value: "moiNhat", label: "Mới nhất" },
  { value: "giaTang", label: "Giá thấp → cao" },
  { value: "giaGiam", label: "Giá cao → thấp" },
  { value: "xemNhieu", label: "Xem nhiều nhất" },
  { value: "cuNhat", label: "Cũ nhất" },
];

const PRICE_PRESETS: { label: string; tu?: number; den?: number }[] = [
  { label: "Dưới 1 triệu", den: 1_000_000 },
  { label: "1 – 5 triệu", tu: 1_000_000, den: 5_000_000 },
  { label: "5 – 10 triệu", tu: 5_000_000, den: 10_000_000 },
  { label: "10 – 20 triệu", tu: 10_000_000, den: 20_000_000 },
  { label: "Trên 20 triệu", tu: 20_000_000 },
];

const TIME_PRESETS: { label: string; days?: number }[] = [
  { label: "Mọi lúc" },
  { label: "24 giờ qua", days: 1 },
  { label: "7 ngày qua", days: 7 },
  { label: "30 ngày qua", days: 30 },
];

const num = (v: string | null) => {
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

function findCategory(tree: DanhMuc[], id: number | undefined): DanhMuc | undefined {
  if (!id) return undefined;
  for (const c of tree) {
    if (c.id === id) return c;
    const child = findCategory(c.danhMucCons ?? [], id);
    if (child) return child;
  }
  return undefined;
}

/** "1.500.000" → 1500000; rỗng/không hợp lệ → undefined. */
const parseMoney = (s: string) => num(s.replace(/[^\d]/g, ""));

export default function PostSearch() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  // ---- Trạng thái lấy từ URL (chia sẻ/quay lại được) ----
  const tuKhoa = (params.get("q") ?? "").trim();
  const idDanhMuc = num(params.get("danhMuc"));
  const idThanhPho = num(params.get("thanhPho"));
  const idPhuongXa = idThanhPho ? num(params.get("phuongXa")) : undefined;
  const giaTu = num(params.get("giaTu"));
  const giaDen = num(params.get("giaDen"));
  const trongNgay = num(params.get("trong"));
  const coThuongLuong = params.get("thuongLuong") === "1";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const defaultSort: SapXepBaiDang = tuKhoa ? "phuHop" : "uuTien";
  const sortParam = params.get("sapXep") as SapXepBaiDang | null;
  const sapXep: SapXepBaiDang =
    sortParam && SORTS.some((s) => s.value === sortParam && (!s.needKeyword || tuKhoa)) ? sortParam : defaultSort;

  useDocumentTitle(tuKhoa ? `Tìm “${tuKhoa}”` : "Tìm kiếm");

  // ---- Ô nhập ----
  const [kw, setKw] = useState(tuKhoa);
  useEffect(() => setKw(tuKhoa), [tuKhoa]);
  const [minInput, setMinInput] = useState("");
  const [maxInput, setMaxInput] = useState("");
  useEffect(() => {
    setMinInput(giaTu ? String(giaTu) : "");
    setMaxInput(giaDen ? String(giaDen) : "");
  }, [giaTu, giaDen]);
  const [showFilters, setShowFilters] = useState(false);
  const suggestions = useSearchSuggestions(kw === tuKhoa ? "" : kw);

  // ---- Dữ liệu ----
  const tree = useFetch(() => danhMucApi.cay(), []);
  const cities = useFetch(() => diaChiApi.thanhPho(), []);
  const wards = useFetch(
    () => (idThanhPho ? diaChiApi.phuongXa(idThanhPho) : Promise.resolve([])),
    [idThanhPho],
  );
  const history = useFetch(
    () => (user ? timKiemApi.lichSu(8) : Promise.resolve([])),
    [user?.idNguoiDung, tuKhoa],
  );
  const popular = useFetch(() => timKiemApi.phoBien(8).catch(() => []), []);
  const result = useFetch(
    () =>
      baiDangApi.tim({
        tuKhoa: tuKhoa || undefined,
        idDanhMuc,
        idThanhPho,
        idPhuongXa,
        giaTu,
        giaDen,
        trongNgay,
        coThuongLuong: coThuongLuong || undefined,
        sapXep,
        page,
        pageSize: PAGE_SIZE,
      }),
    [tuKhoa, idDanhMuc, idThanhPho, idPhuongXa, giaTu, giaDen, trongNgay, coThuongLuong, sapXep, page],
  );

  /** Đổi bộ lọc luôn đưa về trang 1. */
  const update = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    setParams(next);
  };

  const search = (keyword: string) => {
    const q = keyword.trim();
    const sort = params.get("sapXep") ?? undefined;
    // "Phù hợp nhất" chỉ có nghĩa khi có từ khoá.
    update({ q: q || undefined, sapXep: !q && sort === "phuHop" ? undefined : sort });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    search(kw);
  };

  const applyPrice = (e?: FormEvent) => {
    e?.preventDefault();
    let tu = parseMoney(minInput);
    let den = parseMoney(maxInput);
    if (tu && den && tu > den) [tu, den] = [den, tu];
    update({ giaTu: tu ? String(tu) : undefined, giaDen: den ? String(den) : undefined });
  };

  const removeHistory = async (keyword?: string) => {
    try {
      await timKiemApi.xoaLichSu(keyword);
      history.reload();
    } catch (err) {
      toast(getErrorMessage(err), "error");
    }
  };

  // ---- Hiển thị ----
  const categoryName = findCategory(tree.data ?? [], idDanhMuc)?.tenDanhMuc;
  const cityName = (cities.data ?? []).find((c) => c.id === idThanhPho)?.tenThanhPho;
  const wardName = (wards.data ?? []).find((w) => w.id === idPhuongXa)?.tenPhuongXa;
  const priceLabel =
    giaTu && giaDen
      ? `${formatPrice(giaTu)} – ${formatPrice(giaDen)}`
      : giaTu
        ? `Từ ${formatPrice(giaTu)}`
        : giaDen
          ? `Đến ${formatPrice(giaDen)}`
          : undefined;
  const timeLabel = TIME_PRESETS.find((t) => t.days === trongNgay)?.label ?? (trongNgay ? `${trongNgay} ngày qua` : undefined);

  const activeFilters: { key: string; label: string; clear: Record<string, undefined> }[] = [
    tuKhoa && { key: "q", label: `“${tuKhoa}”`, clear: { q: undefined, sapXep: undefined } },
    idDanhMuc && { key: "dm", label: categoryName ?? "Danh mục", clear: { danhMuc: undefined } },
    idThanhPho && { key: "tp", label: cityName ?? "Thành phố", clear: { thanhPho: undefined, phuongXa: undefined } },
    idPhuongXa && { key: "px", label: wardName ?? "Phường/xã", clear: { phuongXa: undefined } },
    priceLabel && { key: "gia", label: priceLabel, clear: { giaTu: undefined, giaDen: undefined } },
    trongNgay && { key: "tg", label: timeLabel ?? "", clear: { trong: undefined } },
    coThuongLuong && { key: "tl", label: "Có thương lượng", clear: { thuongLuong: undefined } },
  ].filter(Boolean) as { key: string; label: string; clear: Record<string, undefined> }[];
  const filterCount = activeFilters.filter((f) => f.key !== "q").length;

  const historyWords = useMemo(
    () => Array.from(new Set((history.data ?? []).map((h) => h.tuKhoa))),
    [history.data],
  );
  const popularWords = (popular.data ?? []).map((p) => p.tuKhoa).filter((w) => !historyWords.includes(w));
  const kwLower = kw.trim().toLocaleLowerCase("vi");
  const datalist = Array.from(
    new Set([...historyWords.filter((h) => !kwLower || h.toLocaleLowerCase("vi").includes(kwLower)), ...suggestions]),
  ).slice(0, 10);

  const items = result.data?.items ?? [];
  const priceIsPreset = (p: { tu?: number; den?: number }) => p.tu === giaTu && p.den === giaDen;

  return (
    <>
      <div className="page-head">
        <h1>{tuKhoa ? `Kết quả cho “${tuKhoa}”` : categoryName ?? "Tất cả bài đăng"}</h1>
      </div>

      <div className="search-layout">
        <aside
          id="search-filters"
          className={`filters panel stack ${showFilters ? "is-open" : ""}`}
          aria-label="Bộ lọc"
        >
          <form
            className="field"
            role="search"
            onSubmit={submit}
          >
            <label htmlFor="kw">Sản phẩm cần tìm</label>
            <div className="search-input">
              <input
                id="kw"
                type="search"
                value={kw}
                list="kw-suggest"
                autoComplete="off"
                onChange={(e) => setKw(e.target.value)}
                placeholder="Ví dụ: iphone 13, xe may vision"
              />
              <button
                className="btn btn-sm"
                aria-label="Tìm"
              >
                <Icon
                  name="search"
                  size={16}
                />
              </button>
            </div>
            <datalist id="kw-suggest">
              {datalist.map((s) => (
                <option
                  key={s}
                  value={s}
                />
              ))}
            </datalist>
            <small className="hint">Gõ không dấu cũng được, ví dụ “dien thoai”.</small>
          </form>

          {historyWords.length > 0 ? (
            <div className="field">
              <div className="field-head">
                <span className="label">Bạn đã tìm gần đây</span>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => void removeHistory()}
                >
                  Xoá tất cả
                </button>
              </div>
              <div className="history">
                {historyWords.map((h) => (
                  <span
                    key={h}
                    className="chip chip-removable"
                  >
                    <button
                      type="button"
                      onClick={() => search(h)}
                    >
                      {h}
                    </button>
                    <button
                      type="button"
                      className="chip-x"
                      aria-label={`Xoá “${h}” khỏi lịch sử`}
                      onClick={() => void removeHistory(h)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            popularWords.length > 0 && (
              <div className="field">
                <span className="label">Tìm kiếm phổ biến</span>
                <div className="history">
                  {popularWords.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className="chip"
                      onClick={() => search(h)}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}

          <div className="field">
            <label htmlFor="dm">Danh mục</label>
            <CategorySelect
              id="dm"
              allowParent
              tree={tree.data ?? []}
              value={idDanhMuc}
              onChange={(id) => update({ danhMuc: id ? String(id) : undefined })}
            />
          </div>

          <div className="field">
            <span className="label">Khu vực</span>
            <LocationFields
              idThanhPho={idThanhPho}
              idPhuongXa={idPhuongXa}
              onChange={(v) =>
                update({
                  thanhPho: v.idThanhPho ? String(v.idThanhPho) : undefined,
                  phuongXa: v.idPhuongXa ? String(v.idPhuongXa) : undefined,
                })
              }
            />
          </div>

          <div className="field">
            <span className="label">Khoảng giá</span>
            <div className="history">
              {PRICE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`chip ${priceIsPreset(p) ? "is-on" : ""}`}
                  aria-pressed={priceIsPreset(p)}
                  onClick={() =>
                    priceIsPreset(p)
                      ? update({ giaTu: undefined, giaDen: undefined })
                      : update({ giaTu: p.tu ? String(p.tu) : undefined, giaDen: p.den ? String(p.den) : undefined })
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
            <form
              className="price-range"
              onSubmit={applyPrice}
            >
              <input
                inputMode="numeric"
                aria-label="Giá từ (đồng)"
                placeholder="Từ (đ)"
                value={minInput}
                onChange={(e) => setMinInput(e.target.value)}
              />
              <span aria-hidden="true">–</span>
              <input
                inputMode="numeric"
                aria-label="Giá đến (đồng)"
                placeholder="Đến (đ)"
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
              />
              <button className="btn btn-ghost btn-sm">Áp dụng</button>
            </form>
          </div>

          <div className="field">
            <span className="label">Thời gian đăng</span>
            <div className="history">
              {TIME_PRESETS.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  className={`chip ${trongNgay === t.days ? "is-on" : ""}`}
                  aria-pressed={trongNgay === t.days}
                  onClick={() => update({ trong: t.days ? String(t.days) : undefined })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <label className="check">
            <input
              type="checkbox"
              checked={coThuongLuong}
              onChange={(e) => update({ thuongLuong: e.target.checked ? "1" : undefined })}
            />
            Chỉ tin có thể thương lượng giá
          </label>

          {activeFilters.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setParams(new URLSearchParams())}
            >
              Xoá tất cả bộ lọc
            </button>
          )}
        </aside>

        <section aria-live="polite">
          <div className="search-toolbar">
            <button
              type="button"
              className="btn btn-ghost btn-sm filters-toggle"
              aria-expanded={showFilters}
              aria-controls="search-filters"
              onClick={() => setShowFilters((v) => !v)}
            >
              <MaterialIcon
                name="tune"
                size={16}
              />{" "}
              Bộ lọc{filterCount > 0 ? ` (${filterCount})` : ""}
            </button>
            <span className="search-count">
              {result.data ? (
                <>
                  Tìm thấy <strong>{result.data.totalCount}</strong> tin
                </>
              ) : (
                " "
              )}
            </span>
            <label className="search-sort">
              <span>Sắp xếp</span>
              <select
                value={sapXep}
                onChange={(e) => update({ sapXep: e.target.value === defaultSort ? undefined : e.target.value })}
              >
                {SORTS.filter((s) => !s.needKeyword || tuKhoa).map((s) => (
                  <option
                    key={s.value}
                    value={s.value}
                  >
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {activeFilters.length > 0 && (
            <div
              className="active-filters"
              aria-label="Bộ lọc đang áp dụng"
            >
              {activeFilters.map((f) => (
                <span
                  key={f.key}
                  className="chip chip-removable is-on"
                >
                  <span>{f.label}</span>
                  <button
                    type="button"
                    className="chip-x"
                    aria-label={`Bỏ lọc ${f.label}`}
                    onClick={() => update(f.clear)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {result.loading && !result.data ? (
            <Spinner />
          ) : result.error ? (
            <ErrorBox
              message={result.error}
              onRetry={result.reload}
            />
          ) : items.length === 0 ? (
            <Empty title="Không có tin nào phù hợp">
              <p>Thử bỏ bớt bộ lọc, dùng từ khoá ngắn hơn hoặc gõ không dấu.</p>
              {activeFilters.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setParams(new URLSearchParams())}
                >
                  Xoá tất cả bộ lọc
                </button>
              )}
              {popularWords.length > 0 && (
                <div className="history empty-suggest">
                  {popularWords.slice(0, 6).map((h) => (
                    <button
                      key={h}
                      type="button"
                      className="chip"
                      onClick={() => search(h)}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              )}
            </Empty>
          ) : (
            <div className={result.loading ? "is-refreshing" : undefined}>
              <div className="grid-posts">
                {items.map((p) => (
                  <PostCard
                    key={p.id}
                    id={p.id}
                    tieuDe={p.tieuDe}
                    giaTien={p.giaTien}
                    anh={p.anhs[0]}
                    noiTrongTin={p.tenThanhPho}
                    ngay={p.ngayDang}
                    dangDay={p.dangDay}
                  />
                ))}
              </div>
              <Pagination
                page={result.data!.page}
                totalPages={result.data!.totalPages}
                onChange={(p) => {
                  update({ page: p > 1 ? String(p) : undefined });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
