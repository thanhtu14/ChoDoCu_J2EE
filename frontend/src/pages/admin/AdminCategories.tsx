import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../components/common/Icon";
import MaterialIcon from "../../components/common/MaterialIcon";
import AdminPageSkeleton from "../../components/admin/AdminPageSkeleton";
import { danhMucApi } from "../../api/danhMuc";
import type { DanhMuc } from "../../types";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

type CategoryDraft = { name: string; parentId: number | null; image: string; status: string };
type FormMode = "edit" | "add-root" | "add-child";
const flatten = (items: DanhMuc[]): DanhMuc[] => items.flatMap(item => [item, ...flatten(item.danhMucCons ?? [])]);
const isActive = (status: string) => status === "HoatDong";
const statusLabel = (status: string) => isActive(status) ? "Hoạt động" : "Ngừng hoạt động";

export default function AdminCategories() {
  useDocumentTitle("Quản lý danh mục");
  const [categories, setCategories] = useState<DanhMuc[]>([]);
  const [expanded, setExpanded] = useState<number[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formMode, setFormMode] = useState<FormMode>("add-root");
  const [draft, setDraft] = useState<CategoryDraft>({ name: "", parentId: null, image: "", status: "HoatDong" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);
  const tableWrapRef = useRef<HTMLDivElement>(null);

  const loadCategories = async () => {
    setLoading(true);
    setError("");
    try {
      const tree = await danhMucApi.cay();
      setCategories(tree);
      setExpanded(tree.map(item => item.id));
    } catch {
      setError("Không tải được danh mục từ máy chủ. Hãy kiểm tra kết nối rồi thử làm mới.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadCategories(); }, []);

  const all = useMemo(() => flatten(categories), [categories]);
  const selected = all.find(item => item.id === selectedId) ?? null;
  const selectedParent = selected?.idDanhMucCha == null ? null : all.find(item => item.id === selected.idDanhMucCha) ?? null;
  const selectedParentInactive = !!selectedParent && !isActive(selectedParent.trangThai);
  const activeCount = all.filter(item => isActive(item.trangThai)).length;

  const resetForm = () => {
    setSelectedId(null);
    setFormMode("add-root");
    setDraft({ name: "", parentId: null, image: "", status: "HoatDong" });
  };

  const selectForEdit = (item: DanhMuc) => {
    setSelectedId(item.id);
    setFormMode("edit");
    setDraft({ name: item.tenDanhMuc, parentId: item.idDanhMucCha, image: item.anhDanhMuc ?? "", status: item.trangThai });
    window.requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const startAdd = (parentId: number | null) => {
    setFormMode(parentId === null ? "add-root" : "add-child");
    setSelectedId(null);
    setDraft({ name: "", parentId, image: "", status: "HoatDong" });
    window.requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.name.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (formMode === "edit" && selectedId !== null) {
        await danhMucApi.capNhat(selectedId, { tenDanhMuc: draft.name.trim(), anhDanhMuc: draft.image.trim() || null, trangThai: draft.status });
        setNotice("Đã cập nhật danh mục.");
      } else {
        await danhMucApi.tao({ idDanhMucCha: formMode === "add-child" ? draft.parentId : null, tenDanhMuc: draft.name.trim(), anhDanhMuc: draft.image.trim() || null });
        setNotice("Đã thêm danh mục.");
      }
      await loadCategories();
      resetForm();
    } catch {
      setError("Không lưu được danh mục. Hãy kiểm tra quyền quản trị và thử lại.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item: DanhMuc) => {
    const nextStatus = isActive(item.trangThai) ? "NgungHoatDong" : "HoatDong";
    const parent = item.idDanhMucCha == null ? null : all.find(category => category.id === item.idDanhMucCha) ?? null;
    if (nextStatus === "HoatDong" && parent && !isActive(parent.trangThai)) {
      setError("Không thể kích hoạt danh mục con khi danh mục cha đang ngừng hoạt động.");
      setNotice("");
      return;
    }
    const action = nextStatus === "NgungHoatDong" ? "ngừng hoạt động" : "kích hoạt lại";
    if (!window.confirm(`Bạn muốn ${action} danh mục “${item.tenDanhMuc}”?`)) return;
    setError("");
    setNotice("");
    try {
      await danhMucApi.capNhat(item.id, {
        tenDanhMuc: item.tenDanhMuc,
        anhDanhMuc: item.anhDanhMuc,
        trangThai: nextStatus,
      });
      if (selectedId === item.id) setDraft(current => ({ ...current, status: nextStatus }));
      setNotice("");
      await loadCategories();
    } catch {
      setError("Không cập nhật được trạng thái danh mục. Hãy kiểm tra quyền quản trị và thử lại.");
    }
  };

  const toggleExpanded = (id: number) => setExpanded(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  useEffect(() => {
    const clearSelectionOutsideTable = (event: MouseEvent) => {
      if (tableWrapRef.current && !tableWrapRef.current.contains(event.target as Node)) setSelectedId(null);
    };
    document.addEventListener("mousedown", clearSelectionOutsideTable);
    return () => document.removeEventListener("mousedown", clearSelectionOutsideTable);
  }, []);

  if (loading && categories.length === 0) return <div className="admin-category-refresh-skeleton" aria-live="polite"><AdminPageSkeleton variant="categories" /></div>;

  const renderChild = (item: DanhMuc) => <tr key={item.id} className={`category-child-row${selectedId === item.id ? " is-selected" : ""}`} onClick={() => selectForEdit(item)}>
    <td><div className="category-name-cell child-name"><span className="category-branch">└</span><Icon name="image" size={15}/><span><strong>{item.tenDanhMuc}</strong><small>#{item.id}</small></span></div></td>
    <td>{all.find(entry => entry.id === item.idDanhMucCha)?.tenDanhMuc ?? "—"}</td>
    <td><span className={`category-status ${isActive(item.trangThai) ? "is-active" : "is-hidden"}`}><i/>{statusLabel(item.trangThai)}</span></td>
    <td><div className="category-row-actions"><button type="button" title="Chỉnh sửa danh mục" onClick={event => { event.stopPropagation(); selectForEdit(item); }}><Icon name="edit" size={15}/></button>{isActive(all.find(category => category.id === item.idDanhMucCha)?.trangThai ?? "NgungHoatDong") && <button type="button" title={isActive(item.trangThai) ? "Chuyển sang ngừng hoạt động" : "Kích hoạt danh mục"} aria-label={isActive(item.trangThai) ? "Chuyển sang ngừng hoạt động" : "Kích hoạt danh mục"} onClick={event => { event.stopPropagation(); void toggleStatus(item); }}><Icon name={isActive(item.trangThai) ? "x" : "check"} size={15}/></button>}</div></td>
  </tr>;

  return <section className="admin-categories-page">
    <header className="admin-categories-heading"><div><div className="admin-version"><span>DANH MỤC &amp; SẢN PHẨM</span></div><h1>Quản lý danh mục</h1><p>Dữ liệu danh mục được tải trực tiếp từ cơ sở dữ liệu.</p></div><div className="admin-categories-heading-actions"><button type="button" className="category-export" onClick={() => window.alert("Chức năng xuất Excel chưa được hỗ trợ.")}>↓ Xuất Excel</button><button type="button" className="category-add-main" onClick={() => startAdd(null)}><Icon name="plus" size={16}/> Thêm danh mục</button><button type="button" className="category-refresh" onClick={() => void loadCategories()} disabled={loading}><MaterialIcon name="refresh" size={16}/> Làm mới dữ liệu</button></div></header>
    {error && <div role="alert" className="admin-category-note">{error}</div>}{notice && <div role="status" className="admin-category-note">{notice}</div>}
    <section className="admin-categories-stats">
      <article className="admin-category-stat category-stat-orange"><div><span>TỔNG DANH MỤC</span><i><Icon name="grid" size={18}/></i></div><strong>{all.length}</strong><small>{categories.length} danh mục chính · {all.length - categories.length} danh mục con</small></article>
      <article className="admin-category-stat category-stat-green"><div><span>ĐANG HOẠT ĐỘNG</span><i><Icon name="check" size={18}/></i></div><strong>{activeCount}</strong><small>Trạng thái HoatDong</small></article>
      <article className="admin-category-stat category-stat-red"><div><span>NGỪNG HOẠT ĐỘNG</span><i><Icon name="trash" size={18}/></i></div><strong>{all.length - activeCount}</strong><small>Trạng thái NgungHoatDong</small></article>
      <article className="admin-category-stat category-stat-blue"><div><span>SỐ DANH MỤC CHÍNH</span><i><Icon name="grid" size={18}/></i></div><strong>{categories.length}</strong><small>Bao gồm các danh mục con trực thuộc</small></article>
    </section>
    <div className="admin-categories-layout">
      <section className="admin-category-list-card"><header><div><h2>Danh sách danh mục</h2><p>Toàn bộ danh mục từ DB, bao gồm cả danh mục ngừng hoạt động.</p></div></header>
        <div className="admin-category-table-wrap" ref={tableWrapRef}><table className="admin-category-table"><thead><tr><th>TÊN / ID DANH MỤC</th><th>CẤP / DANH MỤC CHA</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>{categories.map(parent => <>
          <tr key={parent.id} className={`category-parent-row${selectedId === parent.id ? " is-selected" : ""}`} onClick={() => { selectForEdit(parent); if (parent.danhMucCons?.length) toggleExpanded(parent.id); }}><td><div className="category-name-cell">{parent.danhMucCons?.length > 0 && <button type="button" className="category-expand" aria-label={expanded.includes(parent.id) ? "Thu gọn danh mục" : "Mở danh mục con"} onClick={event => { event.stopPropagation(); toggleExpanded(parent.id); }}><Icon name={expanded.includes(parent.id) ? "down" : "right"} size={14}/></button>}<Icon name="folder" size={17}/><span><strong>{parent.tenDanhMuc}</strong><small>#{parent.id} · {parent.danhMucCons?.length ?? 0} danh mục con</small></span></div></td><td><span className="category-level-pill">Danh mục chính</span></td><td><span className={`category-status ${isActive(parent.trangThai) ? "is-active" : "is-hidden"}`}><i/>{statusLabel(parent.trangThai)}</span></td><td><div className="category-row-actions"><button type="button" title="Thêm danh mục con" onClick={event => { event.stopPropagation(); startAdd(parent.id); }}><Icon name="plus" size={15}/></button><button type="button" title="Chỉnh sửa danh mục" onClick={event => { event.stopPropagation(); selectForEdit(parent); }}><Icon name="edit" size={15}/></button><button type="button" title={isActive(parent.trangThai) ? "Chuyển sang ngừng hoạt động" : "Kích hoạt danh mục"} aria-label={isActive(parent.trangThai) ? "Chuyển sang ngừng hoạt động" : "Kích hoạt danh mục"} onClick={event => { event.stopPropagation(); void toggleStatus(parent); }}><Icon name={isActive(parent.trangThai) ? "x" : "check"} size={15}/></button></div></td></tr>
          {expanded.includes(parent.id) && (parent.danhMucCons ?? []).map(renderChild)}
        </>)}</tbody></table>{categories.length === 0 && <div className="admin-post-empty">Chưa có danh mục.</div>}</div>
        <footer className="admin-category-list-footer"><span>Hiển thị {categories.length} danh mục chính · {all.length} danh mục tổng</span></footer>
      </section>
      <form className="admin-category-form-card" onSubmit={save}>
        <header><div><h2>{formMode === "edit" ? "Chỉnh sửa danh mục" : formMode === "add-child" ? "Thêm danh mục con" : "Thêm danh mục chính"}</h2><p>{formMode === "edit" ? `Đang chọn: ${selected?.tenDanhMuc ?? "—"} · #${selected?.id ?? "—"}` : formMode === "add-child" ? `Danh mục cha: ${all.find(item => item.id === draft.parentId)?.tenDanhMuc ?? "—"}` : "Tạo danh mục mới ở cấp chính"}</p></div>{formMode === "edit" && <span className={`category-status ${isActive(draft.status) ? "is-active" : "is-hidden"}`}><i/>{draft.status}</span>}</header>
        <label className="category-form-field">Tên danh mục <em>*</em><input ref={nameInputRef} required maxLength={255} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} placeholder="Ví dụ: Điện thoại"/></label>
        <label className="category-form-field">Ảnh danh mục<input maxLength={255} value={draft.image} onChange={event => setDraft({ ...draft, image: event.target.value })} placeholder="URL ảnh (nếu có)"/></label>
        <label className="category-form-field">Danh mục cha<select value={draft.parentId ?? ""} onChange={event => setDraft({ ...draft, parentId: event.target.value ? Number(event.target.value) : null })}><option value="">Không có · Danh mục chính</option>{categories.filter(parent => parent.id !== selectedId).map(parent => <option key={parent.id} value={parent.id}>{parent.tenDanhMuc}</option>)}</select></label>
        {formMode === "edit" && <label className="category-form-field">Trạng thái<select value={draft.status} disabled={selectedParentInactive} onChange={event => setDraft({ ...draft, status: event.target.value })}><option value="HoatDong" disabled={selectedParentInactive}>Hoạt động</option><option value="NgungHoatDong">Ngừng hoạt động</option></select>{selectedParentInactive && <small>Hãy kích hoạt danh mục cha trước khi bật danh mục con.</small>}</label>}
        <footer>{formMode === "edit" && !selectedParentInactive && <button type="button" className="category-delete" onClick={() => selected && void toggleStatus(selected)}>{isActive(draft.status) ? "Ngừng hoạt động" : "Kích hoạt lại"}</button>}<span/><button type="button" className="category-cancel" onClick={resetForm}>Hủy</button><button className="category-save" type="submit" disabled={saving || selectedParentInactive}><Icon name="check" size={15}/>{saving ? "Đang lưu…" : formMode === "edit" ? "Lưu thay đổi" : "Thêm danh mục"}</button></footer>
      </form>
    </div>
  </section>;
}
