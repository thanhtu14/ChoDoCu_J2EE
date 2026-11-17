import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../components/common/Icon";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { adminCategoriesSample, type AdminCategorySample } from "../../data/adminCategoriesSample";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

type CategoryDraft = Pick<AdminCategorySample, "name" | "code" | "parentId" | "slug" | "sortOrder" | "description" | "active">;
const flatten = (items: AdminCategorySample[]): AdminCategorySample[] => items.flatMap(item => [item, ...flatten(item.children)]);

export default function AdminCategories() {
  useDocumentTitle("Quản lý danh mục");
  const [categories, setCategories] = useState(adminCategoriesSample);
  const [expanded, setExpanded] = useState<number[]>([1, 2]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formMode, setFormMode] = useState<"edit" | "add-root" | "add-child">("edit");
  const [draft, setDraft] = useState<CategoryDraft>(() => ({ ...adminCategoriesSample[0].children[0] }));
  const [refreshing, setRefreshing] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const refreshCategories = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setCategories(adminCategoriesSample);
      setExpanded([1, 2]);
      setSelectedId(null);
      setSearch("");
      setVisibility("all");
      setStatusFilter("all");
      setFormMode("add-root");
      setDraft({ name: "", code: "", parentId: null, slug: "", sortOrder: 1, description: "", active: true });
      setRefreshing(false);
    }, 650);
  };
  const all = useMemo(() => flatten(categories), [categories]);
  const selected = all.find(item => item.id === selectedId) ?? null;
  const parents = categories;
  const visibleRoots = categories.filter(parent => {
    const matchParent = `${parent.name} ${parent.code}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"));
    const matchVisibility = visibility === "all" || (visibility === "shown" ? parent.active : !parent.active);
    const matchStatus = statusFilter === "all" || (statusFilter === "active" ? parent.active : !parent.active);
    return matchParent && matchVisibility && matchStatus;
  });
  const visibleCount = all.length;

  const changeCategory = (id: number, update: (item: AdminCategorySample) => AdminCategorySample) => {
    const walk = (items: AdminCategorySample[]): AdminCategorySample[] => items.map(item => item.id === id ? update(item) : { ...item, children: walk(item.children) });
    setCategories(walk);
  };
  const selectForEdit = (item: AdminCategorySample) => {
    setSelectedId(item.id);
    setFormMode("edit");
    setDraft({ name: item.name, code: item.code, parentId: item.parentId, slug: item.slug, sortOrder: item.sortOrder, description: item.description, active: item.active });
    window.requestAnimationFrame(() => nameInputRef.current?.focus());
  };
  const startAdd = (parentId: number | null) => {
    setFormMode(parentId === null ? "add-root" : "add-child");
    setSelectedId(parentId ?? selectedId);
    setDraft({ name: "", code: "", parentId, slug: "", sortOrder: 1, description: "", active: true });
    window.requestAnimationFrame(() => nameInputRef.current?.focus());
  };
  const clearForm = () => {
    setSelectedId(null);
    setFormMode("add-root");
    setDraft({ name: "", code: "", parentId: null, slug: "", sortOrder: 1, description: "", active: true });
  };
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) return;
    if (formMode === "edit") {
      if (selectedId === null) return;
      changeCategory(selectedId, item => ({ ...item, ...draft, name }));
    } else {
      const parentId = formMode === "add-child" ? draft.parentId : null;
      const parentName = all.find(item => item.id === parentId)?.name;
      const newItem: AdminCategorySample = { ...draft, name, code: draft.code.trim() || `DM-${Date.now().toString().slice(-4)}`, slug: draft.slug.trim() || name.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), id: Math.max(...all.map(item => item.id), 0) + 1, parentId, children: [] };
      if (parentId === null) setCategories(current => [...current, newItem]);
      else changeCategory(parentId, parent => ({ ...parent, children: [...parent.children, newItem] }));
      if (parentId !== null && !expanded.includes(parentId)) setExpanded(current => [...current, parentId]);
      setSelectedId(newItem.id);
      setDraft({ name: newItem.name, code: newItem.code, parentId: newItem.parentId, slug: newItem.slug, sortOrder: newItem.sortOrder, description: newItem.description, active: newItem.active });
      setFormMode("edit");
      void parentName;
      return;
    }
    setDraft({ ...draft, name });
  };
  const remove = (item: AdminCategorySample) => {
    if (!window.confirm(`Ẩn danh mục “${item.name}” khỏi danh sách?`)) return;
    if (item.parentId === null) setCategories(current => current.map(root => root.id === item.id ? { ...root, active: false } : root));
    else changeCategory(item.parentId, parent => ({ ...parent, children: parent.children.map(child => child.id === item.id ? { ...child, active: false } : child) }));
  };
  const toggleExpanded = (id: number) => setExpanded(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  useEffect(() => {
    const clearSelectionOutsideTable = (event: MouseEvent) => {
      if (tableWrapRef.current && !tableWrapRef.current.contains(event.target as Node)) setSelectedId(null);
    };
    document.addEventListener("mousedown", clearSelectionOutsideTable);
    return () => document.removeEventListener("mousedown", clearSelectionOutsideTable);
  }, []);

  if (refreshing) return <div className="admin-category-refresh-skeleton" aria-live="polite"><AdminPageSkeleton variant="categories" /></div>;

  const renderChild = (item: AdminCategorySample) => <tr key={item.id} className={`category-child-row${selectedId === item.id ? " is-selected" : ""}`} onClick={() => selectForEdit(item)}>
    <td><div className="category-name-cell child-name"><span className="category-branch">└</span><Icon name="image" size={15}/><span><strong>{item.name}</strong><small>{item.code}</small></span></div></td>
    <td>{all.find(entry => entry.id === item.parentId)?.name ?? "—"}</td>
    <td><span className={`category-status ${item.active ? "is-active" : "is-hidden"}`}><i/>{item.active ? "Hiển thị" : "Đã ẩn"}</span></td>
    <td><div className="category-row-actions"><button title="Chỉnh sửa danh mục" onClick={event => { event.stopPropagation(); selectForEdit(item); }}><Icon name="edit" size={15}/></button><button title="Ẩn danh mục" onClick={event => { event.stopPropagation(); remove(item); }}><Icon name="trash" size={15}/></button></div></td>
  </tr>;

  return <section className="admin-categories-page">
    <header className="admin-categories-heading"><div><div className="admin-version"><span>DANH MỤC &amp; SẢN PHẨM</span></div><h1>Quản lý danh mục</h1><p>Tổ chức danh mục chính/con và kiểm soát cách sản phẩm xuất hiện trên sàn.</p></div><div className="admin-categories-heading-actions"><button className="category-export" onClick={() => window.alert("Danh sách danh mục mẫu đã sẵn sàng để xuất.")}>↓ Xuất Excel</button><button className="category-refresh" onClick={refreshCategories}><Icon name="refresh" size={16}/> Làm mới dữ liệu</button><button className="category-add-main" onClick={() => startAdd(null)}><Icon name="plus" size={16}/> Thêm danh mục</button></div></header>
    <section className="admin-categories-stats">
      <article className="admin-category-stat category-stat-orange"><div><span>TỔNG DANH MỤC</span><i><Icon name="grid" size={18}/></i></div><strong>{all.length}</strong><small>{categories.length} danh mục chính <b>·</b> {all.length - categories.length} danh mục con</small></article>
      <article className="admin-category-stat category-stat-green"><div><span>ĐANG HIỂN THỊ</span><i><Icon name="check" size={18}/></i></div><strong>{all.filter(item => item.active).length}</strong><small><b>Hoạt động</b><span> Sẵn sàng cho người dùng đăng bán</span></small></article>
      <article className="admin-category-stat category-stat-red"><div><span>ĐÃ ẨN / TẠM KHÓA</span><i><Icon name="x" size={18}/></i></div><strong>{all.filter(item => !item.active).length}</strong><small>Bài bị ẩn theo cấu hình</small></article>
      <article className="admin-category-stat category-stat-blue"><div><span>SỐ DANH MỤC CHÍNH</span><i><Icon name="grid" size={18}/></i></div><strong>{categories.length}</strong><small>Bao gồm tất cả danh mục con trực thuộc</small></article>
    </section>
    <div className="admin-categories-layout">
      <section className="admin-category-list-card"><header><div><h2>Danh sách danh mục</h2><p>Phân cấp danh mục chính/con · Chọn một dòng để chỉnh sửa</p></div></header>
        <div className="admin-category-toolbar"><label><Icon name="search" size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm tên hoặc mã danh mục…"/></label><select value={visibility} onChange={event => setVisibility(event.target.value)}><option value="all">Tất cả cấp</option><option value="shown">Đang hiển thị</option><option value="hidden">Đã ẩn</option></select><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">Tất cả trạng thái</option><option value="active">Hoạt động</option><option value="hidden">Đã ẩn</option></select><button title="Làm mới bộ lọc" onClick={() => { setSearch(""); setVisibility("all"); setStatusFilter("all"); }}><Icon name="refresh" size={16}/></button></div>
      <div className="admin-category-table-wrap" ref={tableWrapRef}><table className="admin-category-table"><thead><tr><th>TÊN / MÃ DANH MỤC</th><th>CẤP / DANH MỤC CHÍNH</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>{visibleRoots.map(parent => <>
          <tr key={parent.id} className={`category-parent-row${selectedId === parent.id ? " is-selected" : ""}`} onClick={() => { setSelectedId(parent.id); if (parent.children.length) toggleExpanded(parent.id); }}><td><div className="category-name-cell">{parent.children.length > 0 && <button className="category-expand" aria-label={expanded.includes(parent.id) ? "Thu gọn danh mục" : "Mở danh mục con"} onClick={event => { event.stopPropagation(); toggleExpanded(parent.id); }}><Icon name={expanded.includes(parent.id) ? "down" : "right"} size={14}/></button>}<Icon name="folder" size={17}/><span><strong>{parent.name}</strong><small>{parent.code} · {parent.children.length} danh mục con</small></span></div></td><td><span className="category-level-pill">Danh mục chính</span></td><td><span className={`category-status ${parent.active ? "is-active" : "is-hidden"}`}><i/>{parent.active ? "Hiển thị" : "Đã ẩn"}</span></td><td><div className="category-row-actions"><button title="Thêm danh mục con" onClick={event => { event.stopPropagation(); startAdd(parent.id); }}><Icon name="plus" size={15}/></button><button title="Chỉnh sửa danh mục" onClick={event => { event.stopPropagation(); selectForEdit(parent); }}><Icon name="edit" size={15}/></button><button title="Ẩn danh mục" onClick={event => { event.stopPropagation(); remove(parent); }}><Icon name="eye" size={15}/></button></div></td></tr>
          {expanded.includes(parent.id) && parent.children.map(renderChild)}
        </>)}</tbody></table></div>
        <footer className="admin-category-list-footer"><span>Hiển thị <b>{visibleRoots.length ? 1 : 0} – {visibleCount}</b> / {visibleCount} danh mục · 8 dòng/trang</span><nav><button>‹</button><button className="is-current">1</button><button>2</button><button>3</button><button>›</button></nav></footer>
        <aside className="admin-category-note"><Icon name="flag" size={17}/><span><strong>Quy tắc danh mục</strong><small>Danh mục chính tổng hợp sản phẩm của các danh mục con. Ẩn danh mục sẽ ngừng cho phép đăng sản phẩm mới vào danh mục đó.</small></span></aside>
      </section>
      <form className="admin-category-form-card" onSubmit={save}>
        <header><div><h2>{formMode === "edit" ? "Chỉnh sửa danh mục" : formMode === "add-child" ? "Thêm danh mục con" : "Thêm danh mục chính"}</h2><p>{formMode === "edit" ? `Đang chọn: ${selected?.name ?? "—"} · ${selected?.code ?? "—"}` : formMode === "add-child" ? `Danh mục chính: ${all.find(item => item.id === draft.parentId)?.name ?? "—"}` : "Tạo danh mục mới ở cấp chính"}</p></div>{formMode === "edit" && <span className={`category-status ${draft.active ? "is-active" : "is-hidden"}`}><i/>{draft.active ? "Hiển thị" : "Đã ẩn"}</span>}</header>
        <label className="category-form-field">Tên danh mục <em>*</em><input ref={nameInputRef} required value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} placeholder="Ví dụ: Điện thoại"/></label>
        <label className="category-form-field">Mã danh mục <em>*</em><input required value={draft.code} onChange={event => setDraft({ ...draft, code: event.target.value })} placeholder="Ví dụ: DT-DT"/><small>Mã duy nhất, dùng để đối chiếu dữ liệu.</small></label>
        <label className="category-form-field">Danh mục chính<select value={draft.parentId ?? ""} onChange={event => setDraft({ ...draft, parentId: event.target.value ? Number(event.target.value) : null })}><option value="">Không có · Danh mục chính</option>{parents.map(parent => <option key={parent.id} value={parent.id}>{parent.name}</option>)}</select></label>
        <div className="category-form-row"><label className="category-form-field">Đường dẫn (slug)<input value={draft.slug} onChange={event => setDraft({ ...draft, slug: event.target.value })} placeholder="dien-thoai"/></label><label className="category-form-field">Thứ tự<input type="number" min={1} value={draft.sortOrder} onChange={event => setDraft({ ...draft, sortOrder: Number(event.target.value) })}/></label></div>
        <label className="category-form-field">Mô tả<textarea rows={3} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} placeholder="Mô tả ngắn về danh mục…"/></label>
        <label className="category-toggle"><span><strong>Hiển thị trên sàn</strong><small>Tắt để tạm ẩn danh mục khỏi danh sách đăng bán.</small></span><input type="checkbox" checked={draft.active} onChange={event => setDraft({ ...draft, active: event.target.checked })}/><i/></label>
        <footer>{formMode === "edit" && <button type="button" className="category-delete" onClick={() => selected && remove(selected)}>Ẩn danh mục</button>}<span/><button type="button" className="category-cancel" onClick={clearForm}>Hủy</button><button className="category-save" type="submit"><Icon name="check" size={15}/>{formMode === "edit" ? "Lưu thay đổi" : "Thêm danh mục"}</button></footer>
      </form>
    </div>
  </section>;
}
