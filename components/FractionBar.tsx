type Props = { numerator: number; denominator: number; label: string };

export default function FractionBar({ numerator, denominator, label }: Props) {
  return (
    <div className="fraction-visual">
      <div className="fraction-label">{label}: <strong>{numerator}/{denominator}</strong></div>
      <div className="fraction-bar" style={{ gridTemplateColumns: `repeat(${denominator}, 1fr)` }}>
        {Array.from({ length: denominator }, (_, index) => (
          <span key={index} className={index < numerator ? "filled" : ""} />
        ))}
      </div>
    </div>
  );
}
