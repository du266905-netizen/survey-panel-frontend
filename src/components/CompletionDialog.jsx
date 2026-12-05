/* One completion dialog for the money and publication moments.
 *
 * Four surfaces need the same thing after an action lands: a title, one short
 * paragraph (sometimes a reference or a link), and one or two next actions.
 * Keeping it here stops each page from growing its own overlay with different
 * spacing. The overlay is rendered in place; every host page is a full-height
 * main, so no portal is needed. */

import './CompletionDialog.css';

export default function CompletionDialog({ open, title, children, actions, onClose, label }) {
  if (!open) return null;
  return (
    <div
      className="completion-dialog"
      role="dialog"
      aria-modal="true"
      aria-label={label || title}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}
    >
      <section className="completion-dialog-card">
        <h2>{title}</h2>
        <div className="completion-dialog-body">{children}</div>
        {actions ? <footer className="completion-dialog-actions">{actions}</footer> : null}
      </section>
    </div>
  );
}
