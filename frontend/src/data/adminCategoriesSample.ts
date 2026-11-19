export interface AdminCategorySample {
  id: number;
  code: string;
  name: string;
  description: string;
  active: boolean;
  parentId: number | null;
  sortOrder: number;
  slug: string;
  children: AdminCategorySample[];
}

/** Dữ liệu mẫu riêng cho giao diện danh mục; có thể thay bằng API cây danh mục. */
export const adminCategoriesSample: AdminCategorySample[] = [
  { id: 1, code: "DM-DIEN-TU", name: "Đồ điện tử", description: "Điện thoại, máy tính và thiết bị điện tử đã qua sử dụng.", active: true, parentId: null, sortOrder: 1, slug: "do-dien-tu", children: [
    { id: 11, code: "DT-01", name: "Điện thoại", description: "Điện thoại thông minh và điện thoại phổ thông.", active: true, parentId: 1, sortOrder: 1, slug: "dien-thoai", children: [] },
    { id: 12, code: "DT-02", name: "Laptop", description: "Máy tính xách tay và phụ kiện laptop.", active: true, parentId: 1, sortOrder: 2, slug: "laptop", children: [] },
    { id: 13, code: "DT-03", name: "Máy tính bảng", description: "Máy tính bảng và thiết bị đọc sách.", active: true, parentId: 1, sortOrder: 3, slug: "may-tinh-bang", children: [] },
  ] },
  { id: 2, code: "DM-NOI-THAT", name: "Gia dụng & Nội thất", description: "Đồ dùng gia đình, nội thất và thiết bị nhà ở.", active: true, parentId: null, sortOrder: 2, slug: "gia-dung-noi-that", children: [
    { id: 21, code: "GD-01", name: "Máy giặt", description: "Máy giặt, máy sấy và phụ kiện.", active: true, parentId: 2, sortOrder: 1, slug: "may-giat", children: [] },
    { id: 22, code: "GD-02", name: "Bàn ghế", description: "Bàn, ghế và nội thất phòng khách.", active: true, parentId: 2, sortOrder: 2, slug: "ban-ghe", children: [] },
  ] },
  { id: 3, code: "DM-THOI-TRANG", name: "Thời trang & Phụ kiện", description: "Quần áo, giày dép, túi xách và phụ kiện.", active: false, parentId: null, sortOrder: 3, slug: "thoi-trang-phu-kien", children: [
    { id: 31, code: "TT-01", name: "Quần áo", description: "Trang phục nam, nữ và trẻ em.", active: true, parentId: 3, sortOrder: 1, slug: "quan-ao", children: [] },
  ] },
  { id: 4, code: "DM-XE-CO", name: "Xe cộ", description: "Xe máy, xe đạp và phụ tùng phương tiện.", active: true, parentId: null, sortOrder: 4, slug: "xe-co", children: [] },
  { id: 5, code: "DM-ME-BE", name: "Mẹ & Bé", description: "Đồ dùng cho mẹ, trẻ sơ sinh và trẻ nhỏ.", active: true, parentId: null, sortOrder: 5, slug: "me-va-be", children: [
    { id: 51, code: "MB-01", name: "Xe đẩy em bé", description: "Xe đẩy và phụ kiện xe đẩy trẻ em.", active: true, parentId: 5, sortOrder: 1, slug: "xe-day-em-be", children: [] },
  ] },
  { id: 6, code: "DM-THE-THAO", name: "Thể thao & Giải trí", description: "Dụng cụ thể thao, nhạc cụ và đồ giải trí.", active: true, parentId: null, sortOrder: 6, slug: "the-thao-giai-tri", children: [
    { id: 61, code: "TTG-01", name: "Dụng cụ thể thao", description: "Dụng cụ tập luyện và phụ kiện thể thao.", active: true, parentId: 6, sortOrder: 1, slug: "dung-cu-the-thao", children: [] },
  ] },
  { id: 7, code: "DM-VAN-PHONG", name: "Đồ dùng văn phòng", description: "Thiết bị, bàn ghế và vật dụng văn phòng.", active: true, parentId: null, sortOrder: 7, slug: "do-dung-van-phong", children: [] },
  { id: 8, code: "DM-KHAC", name: "Danh mục khác", description: "Các mặt hàng chưa thuộc nhóm danh mục phổ biến.", active: true, parentId: null, sortOrder: 8, slug: "danh-muc-khac", children: [] },
];
