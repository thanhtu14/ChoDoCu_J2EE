import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { BaiDang } from "../../types";
import { formatPrice, timeAgo } from "../../utils/format";
import { imgSrc, onImgError } from "../../utils/image";
import MaterialIcon from "../common/MaterialIcon";
import FavoriteButton from "./FavoriteButton";

function BoostedCard({ post }: { post: BaiDang }) {
  return (
    <article className="group relative mr-space-md flex w-[300px] shrink-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-[#ffb55e] via-primary-container to-[#e5610a] p-[2px] shadow-[0_10px_30px_-12px_rgba(255,122,0,0.7)] transition-transform duration-300 hover:-translate-y-1 sm:w-[340px]">
      <div className="flex h-full flex-col overflow-hidden rounded-[14px] bg-surface-container-lowest">
        <Link
          to={`/bai-dang/${post.id}`}
          aria-label={post.tieuDe}
          className="relative block aspect-[16/10] overflow-hidden bg-surface-container"
        >
          <img
            src={imgSrc(post.anhs[0])}
            alt=""
            loading="lazy"
            onError={onImgError}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent"
            aria-hidden="true"
          />
          <span className="absolute left-space-sm top-space-sm inline-flex items-center gap-space-2xs rounded-full bg-gradient-to-r from-[#ff7a00] to-[#ff3d00] px-space-md py-space-2xs font-caption-bold text-caption-bold text-white shadow-md">
            <MaterialIcon
              name="rocket_launch"
              size={14}
              filled
            />{" "}
            Đẩy tin
          </span>
          <span className="absolute bottom-space-sm left-space-sm font-caption text-caption text-white/95">
            {post.tenDanhMuc}
          </span>
        </Link>
        <FavoriteButton
          id={post.id}
          className="absolute right-space-md top-space-md shadow-sm"
        />
        <div className="flex flex-1 flex-col gap-space-xs p-space-md">
          <span className="font-headline-2 text-headline-2 font-bold text-primary-container">
            {formatPrice(post.giaTien)}
          </span>
          <h3 className="m-0 font-body-1 text-body-1 font-semibold text-on-surface line-clamp-2">
            <Link
              to={`/bai-dang/${post.id}`}
              className="text-inherit no-underline hover:text-primary"
            >
              {post.tieuDe}
            </Link>
          </h3>
          <div className="mt-auto flex items-center justify-between gap-space-sm pt-space-xs font-caption text-caption text-on-surface-variant">
            <span className="inline-flex min-w-0 items-center gap-space-2xs">
              <MaterialIcon
                name="location_on"
                size={14}
                className="shrink-0 text-primary-container"
              />
              <span className="truncate">{post.tenThanhPho}</span>
            </span>
            <span className="shrink-0">{timeAgo(post.ngayDang)}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Số thẻ tối thiểu của một vòng, để dải luôn phủ kín màn hình rộng (thẻ ~316–356px). */
const MIN_THE_MOI_VONG = 8;
/** Thời gian (giây) để trượt qua một thẻ. */
const GIAY_MOI_THE = 4;

/**
 * Dải tin được đẩy: trượt liên tục, vô hạn theo MỘT chiều (phải → trái), không quay ngược.
 * Danh sách được nhân thành 2 nửa giống hệt nhau; track chạy translateX(0 → -50%) rồi lặp lại,
 * điểm nối trùng khít nên không thấy giật. Dừng khi rê chuột/focus hoặc bấm tạm dừng.
 * Các bản sao được aria-hidden + inert để bàn phím và trình đọc màn hình chỉ gặp mỗi tin một lần.
 */
export default function BoostedStrip({ posts }: { posts: BaiDang[] }) {
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const animate = !reduced && posts.length > 1;
  // Mỗi nửa track = posts lặp `lap` lần; cả track = 2 nửa.
  const lap = animate ? Math.ceil(MIN_THE_MOI_VONG / posts.length) : 1;
  const groups = animate ? lap * 2 : 1;
  const duration = posts.length * lap * GIAY_MOI_THE;

  const round =
    "w-9 h-9 rounded-full border-0 cursor-pointer bg-surface-container-lowest shadow-sm hover:bg-primary-fixed flex items-center justify-center text-on-surface transition-colors";

  return (
    <section
      aria-labelledby="boost-title"
      className="rounded-3xl bg-gradient-to-br from-primary-fixed/70 via-surface-container-lowest to-surface-container-lowest p-space-lg sm:p-space-xl"
    >
      <div className="flex flex-wrap items-end justify-between gap-space-sm">
        <div>
          <h2
            id="boost-title"
            className="m-0 flex items-center gap-space-xs font-headline-2 text-headline-2 text-on-surface"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff7a00] to-[#ff3d00] text-white flex items-center justify-center shadow-md">
              <MaterialIcon
                name="rocket_launch"
                size={20}
                filled
              />
            </span>
            Tin đăng mới &amp; Đồ cũ giá tốt
          </h2>
          <p className="m-0 mt-space-2xs font-caption text-caption text-on-surface-variant">
            Tin đang được đẩy, ưu tiên hiển thị đầu trang.
          </p>
        </div>
        {animate && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            aria-label={paused ? "Tiếp tục trượt" : "Tạm dừng trượt"}
            className={round}
          >
            <MaterialIcon
              name={paused ? "play_arrow" : "pause"}
              size={18}
            />
          </button>
        )}
      </div>

      <div className={`boost-marquee mt-space-lg pb-space-md pt-space-xs ${animate ? "" : "is-static"}`}>
        <div
          className={`boost-track ${paused ? "is-paused" : ""}`}
          style={animate ? { animationDuration: `${duration}s` } : undefined}
        >
          {Array.from({ length: groups }, (_, g) =>
            posts.map((p) => (
              <div
                key={`${g}-${p.id}`}
                className="flex shrink-0"
                aria-hidden={g > 0 || undefined}
                inert={g > 0}
              >
                <BoostedCard post={p} />
              </div>
            )),
          )}
        </div>
      </div>
    </section>
  );
}
