import type { DanhMuc } from "../../types";

interface Props {
  tree: DanhMuc[];
  value: number | undefined;
  onChange: (id: number | undefined) => void;
  placeholder?: string;
  id?: string;
  required?: boolean;
  /** Cho chọn cả danh mục cha (dùng khi lọc tìm kiếm: BE trả về tin của mọi danh mục con). */
  allowParent?: boolean;
}

/**
 * Mặc định chỉ chọn được danh mục "lá" (khi đăng tin, bài phải gắn với danh mục con).
 * Danh mục gốc không có con thì tự nó là lá. Với allowParent, mỗi nhóm có thêm mục "Tất cả …".
 */
export default function CategorySelect({
  tree,
  value,
  onChange,
  placeholder = "Tất cả danh mục",
  id,
  required,
  allowParent = false,
}: Props) {
  return (
    <select
      id={id}
      required={required}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
    >
      <option value="">{placeholder}</option>
      {tree.map((root) =>
        root.danhMucCons.length > 0 ? (
          <optgroup
            key={root.id}
            label={root.tenDanhMuc}
          >
            {allowParent && <option value={root.id}>Tất cả {root.tenDanhMuc}</option>}
            {root.danhMucCons.map((c) => (
              <option
                key={c.id}
                value={c.id}
              >
                {c.tenDanhMuc}
              </option>
            ))}
          </optgroup>
        ) : (
          <option
            key={root.id}
            value={root.id}
          >
            {root.tenDanhMuc}
          </option>
        ),
      )}
    </select>
  );
}
