import type { Banner } from "../types";

/** Banner mẫu theo đúng shape API để dùng thay thế khi BE chưa trả dữ liệu. */
export const adminBannersSample: Banner[] = [
  { id: 1, hinhAnh: null, viTri: "Vị trí #1 (Top Slider)", ngaySua: "2026-11-14T08:00:00" },
  { id: 2, hinhAnh: null, viTri: "Vị trí #2 (Top Slider)", ngaySua: "2026-11-13T08:00:00" },
  { id: 3, hinhAnh: null, viTri: "Vị trí #3 (Top Slider)", ngaySua: "2026-11-12T08:00:00" },
  { id: 4, hinhAnh: null, viTri: "Vị trí #4 (Top Slider)", ngaySua: "2026-11-11T08:00:00" },
];
