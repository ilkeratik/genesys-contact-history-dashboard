import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
  { keys: ["/"], label: "Focus customer search" },
  { keys: ["↑", "↓"], label: "Select previous / next interaction" },
  { keys: ["E"], label: "Toggle Customize Layout mode" },
  { keys: ["?"], label: "Show or hide keyboard shortcuts" },
  { keys: ["Esc"], label: "Close open panel or dialog" },
];

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-dialog-title"
      >
        <div className="modal-header">
          <h2 id="shortcuts-dialog-title">
            <Keyboard size={16} /> Keyboard Shortcuts
          </h2>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
          >
            <X size={15} />
          </button>
        </div>

        <ul className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <li key={item.label} className="shortcut-row">
              <span>{item.label}</span>
              <span className="shortcut-keys">
                {item.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
