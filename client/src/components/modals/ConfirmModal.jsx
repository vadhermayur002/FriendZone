import React from "react";

export default function ConfirmModal({ open, title, message, onConfirm, onCancel }) {
  if (!open) return null;

  return (
    <div style={styles.backdrop} onClick={onCancel}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={styles.title}>{title}</h3>
        <div style={styles.message}>{message}</div>

        <div style={styles.actions}>
          <button style={styles.cancel} onClick={onCancel}>Cancel</button>
          <button style={styles.confirm} onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000
  },
  modal: {
    width: 360,
    background: '#fff',
    borderRadius: 12,
    padding: 20,
    boxShadow: '0 10px 30px rgba(0,0,0,0.15)'
  },
  title: { margin: 0, marginBottom: 8 },
  message: { marginBottom: 18, color: '#555' },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
  cancel: { background: 'transparent', border: 'none', cursor: 'pointer' },
  confirm: { background: '#e53935', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 6, cursor: 'pointer' }
};