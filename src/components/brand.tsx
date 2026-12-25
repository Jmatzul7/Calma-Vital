export function Brand() {
  return (
    <div className="brand-group">
      <div className="brand-logo" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12h6" />
          <path d="M12 9v6" />
        </svg>
      </div>
      <div>
        <div className="brand-title">CalmaVital</div>
        <div className="brand-sub">Seguimiento diario de pastillas, hábitos y bienestar</div>
      </div>
    </div>
  );
}
