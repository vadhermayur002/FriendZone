const forwardStyles = {
  backdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.35)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000
  },
  modal: {
    width: 420,
    background: '#fff',
    borderRadius: 12,
    padding: 18,
    boxShadow: '0 10px 30px rgba(0,0,0,0.12)'
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 6px',
    borderBottom: '1px solid #f0f0f0'
  }
};

export default forwardStyles;