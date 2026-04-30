import { useEffect, useState } from 'react';

/**
 * Slide-in toast at top of screen. Auto-dismisses after 5 seconds.
 * Click to dismiss. Click handler optional — navigates if provided.
 */
export default function Toast({ items, onDismiss, onItemClick }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (items && items.length > 0) {
      setVisible(true);
      const t = setTimeout(() => setVisible(false), 5000);
      return () => clearTimeout(t);
    }
  }, [items]);

  useEffect(() => {
    if (!visible && items && items.length > 0) {
      const t = setTimeout(() => onDismiss?.(), 350);
      return () => clearTimeout(t);
    }
  }, [visible, items, onDismiss]);

  if (!items || items.length === 0) return null;

  return (
    <div
      className={`toast-container ${visible ? 'toast-show' : 'toast-hide'}`}
      onClick={() => setVisible(false)}
    >
      <div className="toast-card">
        <div className="toast-title">
          🎉 You have {items.length === 1 ? 'something new!' : `${items.length} new things!`}
        </div>
        <div className="toast-list">
          {items.map((it, i) => (
            <div
              key={i}
              className="toast-item"
              onClick={(e) => { e.stopPropagation(); onItemClick?.(it); setVisible(false); }}
            >
              <span style={{ fontSize: 18 }}>{it.icon}</span>
              <span>{it.label}</span>
              <span style={{ marginLeft: 'auto', color: 'var(--brand-green)' }}>→</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
