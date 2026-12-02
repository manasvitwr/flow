import { useState } from "react";
import { Eye, EyeOff, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import ConfirmDialog from "./ConfirmDialog";
import { BOOKMARK_ICON_KEYS } from "../utils/bookmarkIcons";
import { getBookmarkIcon } from "../utils/bookmarkIconMap";
import { MAX_BOOKMARK_NAME_LENGTH, validateBookmarkName } from "../utils/bookmarks";
import type { BookmarkOption } from "../types";

interface BookmarkManagerProps {
  options: BookmarkOption[];
  onAdd: (label: string, icon: string) => void;
  onEdit: (id: string, updates: { label?: string; icon?: string }) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  onRestoreDefaults: () => void;
}

interface FormState {
  id: string | null;
  label: string;
  icon: string;
}

export default function BookmarkManager({
  options,
  onAdd,
  onEdit,
  onDelete,
  onToggle,
  onRestoreDefaults,
}: BookmarkManagerProps) {
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const activeCount = options.filter((o) => o.active).length;

  function startAdd() {
    setForm({ id: null, label: "", icon: "star" });
    setFormError(null);
  }

  function startEdit(opt: BookmarkOption) {
    setForm({ id: opt.id, label: opt.label, icon: opt.icon });
    setFormError(null);
  }

  function cancelForm() {
    setForm(null);
    setFormError(null);
  }

  function saveForm() {
    if (!form) return;
    const error = validateBookmarkName(form.label, options, form.id ?? undefined);
    if (error) {
      setFormError(error);
      return;
    }
    const label = form.label.trim();
    if (form.id === null) onAdd(label, form.icon);
    else onEdit(form.id, { label, icon: form.icon });
    setForm(null);
    setFormError(null);
  }

  const pendingOption = pendingDeleteId ? options.find((o) => o.id === pendingDeleteId) : null;

  return (
    <div className="bookmark-manager">
      {form ? (
        <div className="bookmark-form">
          <div className="bookmark-form-field">
            <label htmlFor="bookmark-name">Name</label>
            <input
              id="bookmark-name"
              className="flow-input"
              value={form.label}
              maxLength={MAX_BOOKMARK_NAME_LENGTH}
              autoFocus
              placeholder="e.g. Reading"
              onChange={(e) => {
                setForm({ ...form, label: e.target.value });
                setFormError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveForm();
              }}
            />
            {formError && (
              <span className="bookmark-form-error" role="alert">
                {formError}
              </span>
            )}
          </div>

          <div className="bookmark-form-field">
            <label>Icon</label>
            <div className="bookmark-icon-picker">
              {BOOKMARK_ICON_KEYS.map((key) => {
                const Icon = getBookmarkIcon(key);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`bookmark-icon-option ${form.icon === key ? "selected" : ""}`}
                    aria-label={key}
                    aria-pressed={form.icon === key}
                    onClick={() => setForm({ ...form, icon: key })}
                  >
                    <Icon size={16} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bookmark-form-actions">
            <button type="button" className="flow-btn flow-btn-cancel" onClick={cancelForm}>
              Cancel
            </button>
            <button
              type="button"
              className="flow-btn flow-btn-primary"
              onClick={saveForm}
              disabled={!form.label.trim()}
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        <ul className="bookmark-manager-list">
          {options.map((opt) => {
            const Icon = getBookmarkIcon(opt.icon);
            const isLastActive = opt.active && activeCount <= 1;
            return (
              <li key={opt.id} className={`bookmark-manager-row ${opt.active ? "" : "inactive"}`}>
                <span className="bookmark-manager-icon">
                  <Icon size={16} />
                </span>
                <span className="bookmark-manager-label">{opt.label}</span>
                <span className="bookmark-manager-badge">{opt.isDefault ? "Default" : "Custom"}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={opt.active ? `Hide ${opt.label}` : `Show ${opt.label}`}
                  title={isLastActive ? "At least one active bookmark is required" : undefined}
                  disabled={isLastActive}
                  onClick={() => onToggle(opt.id)}
                >
                  {opt.active ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Edit ${opt.label}`}
                  onClick={() => startEdit(opt)}
                >
                  <Pencil size={14} />
                </button>
                {!opt.isDefault && (
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    aria-label={`Delete ${opt.label}`}
                    onClick={() => setPendingDeleteId(opt.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!form && (
        <div className="bookmark-manager-actions">
          <button type="button" className="bookmark-add-btn" onClick={startAdd}>
            <Plus size={14} /> Add Bookmark
          </button>
          <button
            type="button"
            className="bookmark-restore-btn"
            onClick={onRestoreDefaults}
            title="Restore the default names and icons"
          >
            <RotateCcw size={13} /> Restore defaults
          </button>
        </div>
      )}

      {pendingOption && (
        <ConfirmDialog
          title={`Remove "${pendingOption.label}"?`}
          confirmLabel="Remove"
          cancelLabel="Cancel"
          onConfirm={() => {
            onDelete(pendingOption.id);
            setPendingDeleteId(null);
          }}
          onCancel={() => setPendingDeleteId(null)}
        >
          This removes the "{pendingOption.label}" bookmark option. Bookmarks already on your timeline keep their
          current name and icon.
        </ConfirmDialog>
      )}
    </div>
  );
}
