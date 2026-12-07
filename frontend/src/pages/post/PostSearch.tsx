import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { baiDangApi } from "../../api/baiDang";
import { danhMucApi } from "../../api/danhMuc";
import { diaChiApi } from "../../api/diaChi";
import { timKiemApi } from "../../api/timKiem";
import CategorySelect from "../../components/common/CategorySelect";
import LocationFields from "../../components/common/LocationFields";
import MaterialIcon from "../../components/common/MaterialIcon";
import Pagination from "../../components/common/Pagination";
import SearchResultCard, { type ResultView } from "../../components/common/SearchResultCard";
import { ErrorBox } from "../../components/common/State";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { formatPrice } from "../../utils/format";
import type { DanhMuc, SapXepBaiDang } from "../../types";

const PAGE_SIZE = 12;

const SORTS: { value: SapXepBaiDang; label: string; icon: string; needKeyword?: boolean }[] = [
  { value: "phuHop", label: "Phù hợp nhất", icon: "auto_awesome", needKeyword: true },
  { value: "uuTien", label: "Nổi bật", icon: "local_fire_department" },
  { value: "moiNhat", label: "Mới nhất", icon: "schedule" },
  { value: "giaTang", label: "Giá thấp", icon: "arrow_upward" },
  { value: "giaGiam", label: "Giá cao", icon: "arrow_downward" },
  { value: "xemNhieu", label: "Xem nhiều", icon: "visibility" },
  { value: "cuNhat", label: "Cũ nhất", icon: "history" },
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
  { label: "24 giờ", days: 1 },
  { label: "7 ngày", days: 7 },
  { label: "30 ngày", days: 30 },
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
/** 1500000 → "1.500.000" (hiển thị trong ô nhập giá). */
const moneyText = (n: number | undefined) => (n ? n.toLocaleString("vi-VN") : "");

function FilterSection({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <section className="sf-section">
      <h3 className="sf-title">
        <MaterialIcon
          name={icon}
          size={18}
        />
        {title}
      </h3>
      {children}
    </section>
  );
}

const VIEW_KEY = "chodocu.searchView";

function SkeletonGrid({ view }: { view: ResultView }) {
  return (
    <div
      className={`rc-grid rc-grid-${view}`}
      aria-hidden="true"
    >
      {Array.from({ length: view === "list" ? 4 : 8 }, (_, i) => (
        <div
          key={i}
          className={`post-skel post-skel-${view}`}
        >
          <i className="post-skel-media" />
          <span>
            <i className="post-skel-short" />
            <i />
            <i className="post-skel-price" />
            <i className="post-skel-short" />
          </span>
        </div>
      ))}
    </div>
  );
}

export default function PostSearch() {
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

  // ---- Ô nhập giá ----
  const [minInput, setMinInput] = useState("");
  const [maxInput, setMaxInput] = useState("");
  useEffect(() => {
    setMinInput(moneyText(giaTu));
    setMaxInput(moneyText(giaDen));
  }, [giaTu, giaDen]);

  // ---- Kiểu hiển thị: lưới / danh sách (nhớ lựa chọn) ----
  const [view, setView] = useState<ResultView>(() =>
    localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid",
  );
  const changeView = (v: ResultView) => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };

  // ---- Bộ lọc dạng ngăn kéo trên mobile ----
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => {
    if (!showFilters) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShowFilters(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [showFilters]);

  // ---- Dữ liệu ----
  const tree = useFetch(() => danhMucApi.cay(), []);
  const cities = useFetch(() => diaChiApi.thanhPho(), []);
  const wards = useFetch(
    () => (idThanhPho ? diaChiApi.phuongXa(idThanhPho) : Promise.resolve([])),
    [idThanhPho],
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

  /** Xoá mọi bộ lọc nhưng giữ từ khoá đang tìm. */
  const resetFilters = () => setParams(tuKhoa ? new URLSearchParams({ q: tuKhoa }) : new URLSearchParams());

  const search = (keyword: string) => update({ q: keyword.trim() || undefined, sapXep: undefined });

  const applyPrice = (e?: FormEvent) => {
    e?.preventDefault();
    let tu = parseMoney(minInput);
    let den = parseMoney(maxInput);
    if (tu && den && tu > den) [tu, den] = [den, tu];
    update({ giaTu: tu ? String(tu) : undefined, giaDen: den ? String(den) : undefined });
  };

  // Nhập khoảng giá xong (ngừng gõ ~0,7s) thì tự áp dụng, không cần bấm nút.
  // Khi "Từ" lớn hơn "Đến" thì chờ người dùng sửa xong; nhấn Enter sẽ tự đổi chỗ hai giá trị.
  useEffect(() => {
    const tu = parseMoney(minInput);
    const den = parseMoney(maxInput);
    if (tu === giaTu && den === giaDen) return;
    if (tu && den && tu > den) return;
    const timer = setTimeout(
      () => update({ giaTu: tu ? String(tu) : undefined, giaDen: den ? String(den) : undefined }),
      700,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minInput, maxInput]);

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
  const timeLabel = TIME_PRESETS.find((t) => t.days === trongNgay)?.label ?? (trongNgay ? `${trongNgay} ngày` : "");

  type ActiveFilter = { key: string; icon: string; label: string; clear: Record<string, undefined> };
  const activeFilters = [
    tuKhoa && { key: "q", icon: "search", label: `“${tuKhoa}”`, clear: { q: undefined, sapXep: undefined } },
    idDanhMuc && { key: "dm", icon: "category", label: categoryName ?? "Danh mục", clear: { danhMuc: undefined } },
    idThanhPho && {
      key: "tp",
      icon: "location_on",
      label: cityName ?? "Thành phố",
      clear: { thanhPho: undefined, phuongXa: undefined },
    },
    idPhuongXa && { key: "px", icon: "near_me", label: wardName ?? "Phường/xã", clear: { phuongXa: undefined } },
    priceLabel && { key: "gia", icon: "sell", label: priceLabel, clear: { giaTu: undefined, giaDen: undefined } },
    trongNgay && { key: "tg", icon: "schedule", label: `Đăng trong ${timeLabel}`, clear: { trong: undefined } },
    coThuongLuong && { key: "tl", icon: "handshake", label: "Có thương lượng", clear: { thuongLuong: undefined } },
  ].filter(Boolean) as ActiveFilter[];
  const filterCount = activeFilters.filter((f) => f.key !== "q").length;

  const popularWords = (popular.data ?? []).map((p) => p.tuKhoa).filter((w) => w !== tuKhoa);
  const items = result.data?.items ?? [];
  const total = result.data?.totalCount;
  const priceIsPreset = (p: { tu?: number; den?: number }) => p.tu === giaTu && p.den === giaDen;
  const title = tuKhoa ? (
    <>
      Kết quả cho <span className="search-hero-kw">“{tuKhoa}”</span>
    </>
  ) : (
    (categoryName ?? "Tất cả tin đăng")
  );

  return (
    <>
      <div className="search-hero">
        <div>
          <h1>{title}</h1>
          <p className="search-hero-sub">
            {total !== undefined ? (
              <>
                <strong>{total.toLocaleString("vi-VN")}</strong> tin đăng
              </>
            ) : (
              "Đang tìm…"
            )}
            <span aria-hidden="true">·</span>
            <MaterialIcon
              name="location_on"
              size={16}
            />
            {wardName ? `${wardName}, ` : ""}
            {cityName ?? "Toàn quốc"}
            {categoryName && tuKhoa && (
              <>
                <span aria-hidden="true">·</span>
                {categoryName}
              </>
            )}
          </p>
        </div>
      </div>

      <div className="search-layout">
        <div
          className={`sf-backdrop ${showFilters ? "is-open" : ""}`}
          onClick={() => setShowFilters(false)}
          aria-hidden="true"
        />
        <aside
          id="search-filters"
          className={`sf ${showFilters ? "is-open" : ""}`}
          aria-label="Bộ lọc"
        >
          <div className="sf-head">
            <h2>
              <MaterialIcon
                name="tune"
                size={20}
              />
              Bộ lọc
              {filterCount > 0 && <span className="sf-badge">{filterCount}</span>}
            </h2>
            {filterCount > 0 && (
              <button
                type="button"
                className="link-btn"
                onClick={resetFilters}
              >
                Đặt lại
              </button>
            )}
            <button
              type="button"
              className="sf-close"
              aria-label="Đóng bộ lọc"
              onClick={() => setShowFilters(false)}
            >
              <MaterialIcon name="close" />
            </button>
          </div>

          <div className="sf-body">
            <FilterSection
              icon="category"
              title="Danh mục"
            >
              <CategorySelect
                id="dm"
                allowParent
                tree={tree.data ?? []}
                value={idDanhMuc}
                onChange={(id) => update({ danhMuc: id ? String(id) : undefined })}
              />
            </FilterSection>

            <FilterSection
              icon="location_on"
              title="Khu vực"
            >
              <div className="sf-stack">
                <LocationFields
                  idThanhPho={idThanhPho}
                  idPhuongXa={idPhuongXa}
                  cityPlaceholder="Toàn quốc"
                  onChange={(v) =>
                    update({
                      thanhPho: v.idThanhPho ? String(v.idThanhPho) : undefined,
                      phuongXa: v.idPhuongXa ? String(v.idPhuongXa) : undefined,
                    })
                  }
                />
              </div>
            </FilterSection>

            <FilterSection
              icon="sell"
              title="Khoảng giá"
            >
              <div className="sf-chips">
                {PRICE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className={`sf-chip ${priceIsPreset(p) ? "is-on" : ""}`}
                    aria-pressed={priceIsPreset(p)}
                    onClick={() =>
                      priceIsPreset(p)
                        ? update({ giaTu: undefined, giaDen: undefined })
                        : update({
                            giaTu: p.tu ? String(p.tu) : undefined,
                            giaDen: p.den ? String(p.den) : undefined,
                          })
                    }
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <form
                className="sf-price"
                onSubmit={applyPrice}
              >
                <label className="sf-money">
                  <span className="sr-only">Giá từ (đồng)</span>
                  <input
                    inputMode="numeric"
                    placeholder="Tối thiểu"
                    value={minInput}
                    onChange={(e) => setMinInput(moneyText(parseMoney(e.target.value)))}
                  />
                  <em>đ</em>
                </label>
                <span
                  className="sf-dash"
                  aria-hidden="true"
                />
                <label className="sf-money">
                  <span className="sr-only">Giá đến (đồng)</span>
                  <input
                    inputMode="numeric"
                    placeholder="Tối đa"
                    value={maxInput}
                    onChange={(e) => setMaxInput(moneyText(parseMoney(e.target.value)))}
                  />
                  <em>đ</em>
                </label>
                <button
                  type="submit"
                  className="sr-only"
                >
                  Áp dụng
                </button>
              </form>
            </FilterSection>

            <FilterSection
              icon="schedule"
              title="Thời gian đăng"
            >
              <div
                className="sf-segment"
                role="radiogroup"
                aria-label="Thời gian đăng"
              >
                {TIME_PRESETS.map((t) => {
                  const on = t.days === trongNgay;
                  return (
                    <button
                      key={t.label}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={on ? "is-on" : undefined}
                      onClick={() => update({ trong: t.days ? String(t.days) : undefined })}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </FilterSection>

            <label className="sf-switch">
              <span>
                <b>Giá có thể thương lượng</b>
                <small>Chỉ hiện tin người bán cho phép trả giá</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={coThuongLuong}
                onChange={(e) => update({ thuongLuong: e.target.checked ? "1" : undefined })}
              />
              <i aria-hidden="true" />
            </label>
          </div>

          <div className="sf-foot">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={resetFilters}
              disabled={filterCount === 0}
            >
              Đặt lại
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setShowFilters(false)}
            >
              Xem {total !== undefined ? total.toLocaleString("vi-VN") : ""} kết quả
            </button>
          </div>
        </aside>

        <section
          className="search-main"
          aria-live="polite"
          aria-busy={result.loading}
        >
          <div className="search-toolbar">
            <button
              type="button"
              className="filters-toggle"
              aria-expanded={showFilters}
              aria-controls="search-filters"
              onClick={() => setShowFilters(true)}
            >
              <MaterialIcon
                name="tune"
                size={18}
              />
              Bộ lọc
              {filterCount > 0 && <span className="sf-badge">{filterCount}</span>}
            </button>
            <div
              className="sort-tabs"
              role="radiogroup"
              aria-label="Sắp xếp"
            >
              {SORTS.filter((s) => !s.needKeyword || tuKhoa).map((s) => {
                const on = s.value === sapXep;
                return (
                  <button
                    key={s.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className={`sort-tab ${on ? "is-on" : ""}`}
                    onClick={() => update({ sapXep: s.value === defaultSort ? undefined : s.value })}
                  >
                    <MaterialIcon
                      name={s.icon}
                      size={16}
                    />
                    {s.label}
                  </button>
                );
              })}
            </div>
            <div
              className="view-toggle"
              role="radiogroup"
              aria-label="Kiểu hiển thị"
            >
              {(
                [
                  ["grid", "grid_view", "Dạng lưới"],
                  ["list", "view_agenda", "Dạng danh sách"],
                ] as const
              ).map(([v, icon, label]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={view === v}
                  aria-label={label}
                  title={label}
                  className={view === v ? "is-on" : undefined}
                  onClick={() => changeView(v)}
                >
                  <MaterialIcon
                    name={icon}
                    size={18}
                  />
                </button>
              ))}
            </div>
          </div>

          {activeFilters.length > 0 && (
            <div
              className="active-filters"
              aria-label="Bộ lọc đang áp dụng"
            >
              {activeFilters.map((f) => (
                <span
                  key={f.key}
                  className="af-chip"
                >
                  <MaterialIcon
                    name={f.icon}
                    size={15}
                  />
                  <span>{f.label}</span>
                  <button
                    type="button"
                    aria-label={`Bỏ lọc ${f.label}`}
                    onClick={() => update(f.clear)}
                  >
                    <MaterialIcon
                      name="close"
                      size={14}
                    />
                  </button>
                </span>
              ))}
              {activeFilters.length > 1 && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setParams(new URLSearchParams())}
                >
                  Xoá tất cả
                </button>
              )}
            </div>
          )}

          {result.loading && !result.data ? (
            <SkeletonGrid view={view} />
          ) : result.error ? (
            <ErrorBox
              message={result.error}
              onRetry={result.reload}
            />
          ) : items.length === 0 ? (
            <div className="search-empty">
              <span className="search-empty-icon">
                <MaterialIcon
                  name="search_off"
                  size={40}
                />
              </span>
              <h2>Chưa tìm thấy tin phù hợp</h2>
              <ul>
                <li>Kiểm tra lại chính tả hoặc gõ không dấu, ví dụ “dien thoai”.</li>
                <li>Dùng từ khoá ngắn và chung hơn, ví dụ “iphone” thay vì “iphone 13 pro max 256gb”.</li>
                {filterCount > 0 && <li>Bỏ bớt bộ lọc khu vực, giá hoặc thời gian.</li>}
              </ul>
              {filterCount > 0 && (
                <button
                  type="button"
                  className="btn"
                  onClick={resetFilters}
                >
                  <MaterialIcon
                    name="filter_alt_off"
                    size={18}
                  />
                  Bỏ tất cả bộ lọc
                </button>
              )}
              {popularWords.length > 0 && (
                <div className="search-empty-popular">
                  <span>Mọi người đang tìm</span>
                  <div className="sf-chips">
                    {popularWords.slice(0, 6).map((h) => (
                      <button
                        key={h}
                        type="button"
                        className="sf-chip"
                        onClick={() => search(h)}
                      >
                        <MaterialIcon
                          name="trending_up"
                          size={15}
                        />
                        {h}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className={result.loading ? "is-refreshing" : undefined}>
              <div className={`rc-grid rc-grid-${view}`}>
                {items.map((p) => (
                  <SearchResultCard
                    key={p.id}
                    post={p}
                    keyword={tuKhoa}
                    view={view}
                  />
                ))}
              </div>
              {result.data && result.data.totalPages > 1 && (
                <p className="search-page-info">
                  Trang {result.data.page}/{result.data.totalPages}
                </p>
              )}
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
