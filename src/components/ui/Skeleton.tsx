export function SkeletonLines({ count = 3 }: { count?: number }) {
  return (
    <div className="skeleton-stack" aria-hidden="true">
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="skeleton-bar"
          style={{ width: idx === count - 1 ? "64%" : idx % 2 === 1 ? "88%" : "100%" }}
        />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 4 }: { rows?: number }) {
  return (
    <div className="skeleton-table" aria-hidden="true">
      {Array.from({ length: rows }, (_, idx) => (
        <div key={idx} className="skeleton-row">
          <span className="skeleton-bar" style={{ width: "16%" }} />
          <span className="skeleton-bar" style={{ width: "14%" }} />
          <span className="skeleton-bar" style={{ width: "26%" }} />
          <span className="skeleton-bar" style={{ width: "18%" }} />
          <span className="skeleton-bar" style={{ width: "12%" }} />
        </div>
      ))}
    </div>
  );
}
