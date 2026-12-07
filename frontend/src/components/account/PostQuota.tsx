import { Link } from "react-router-dom";
import { nguoiDungApi } from "../../api/nguoiDung";
import { useFetch } from "../../hooks/useFetch";
import MaterialIcon from "../common/MaterialIcon";

/** Số lượt đăng tin và đẩy tin còn lại của người dùng (BE: GET /api/nguoi-dung/me → luotDang, luotDay). */
export function usePostQuota() {
  return useFetch(() => nguoiDungApi.layHoSo(), []);
}

interface Props {
  luotDang?: number;
  luotDay?: number;
  loading?: boolean;
}

export default function PostQuota({ luotDang, luotDay, loading }: Props) {
  const items = [
    { label: "Lượt đăng tin còn lại", value: luotDang, icon: "post_add" },
    { label: "Lượt đẩy tin còn lại", value: luotDay, icon: "bolt" },
  ];
  return (
    <div className="bg-surface-container-lowest rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-space-md flex flex-wrap items-center gap-space-lg">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-space-sm">
          <span className="grid place-items-center w-10 h-10 rounded-full bg-primary-container/15 text-primary">
            <MaterialIcon name={i.icon} size={20} filled />
          </span>
          <div className="flex flex-col">
            <span className="font-caption text-caption text-on-surface-variant">{i.label}</span>
            <strong
              className={`font-headline-2 text-headline-2 ${i.value === 0 ? "text-error" : "text-on-surface"}`}
            >
              {loading || i.value === undefined ? "…" : i.value}
            </strong>
          </div>
        </div>
      ))}
      <Link
        to="/dich-vu"
        className="ml-auto inline-flex items-center gap-space-xs font-button-text text-button-text text-primary no-underline hover:underline"
      >
        Mua thêm lượt <MaterialIcon name="arrow_forward" size={16} />
      </Link>
    </div>
  );
}
