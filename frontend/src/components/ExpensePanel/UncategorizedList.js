function fmt(n) {
  const value = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Math.abs(n || 0));
  return n < 0 ? `-${value}` : value;
}

export default function UncategorizedList({ transactions, categories, onChange }) {
  return (
    <ul className="uncat">
      {transactions.map((tx) => (
        <li key={tx.id} className="uncat__row">
          <div className="uncat__main">
            <span className="uncat__desc">{tx.description}</span>
            <span className="uncat__meta">{tx.transaction_date}</span>
          </div>
          <div className="uncat__amount">{fmt(tx.amount)}</div>
          <select
            className="uncat__select"
            value=""
            onChange={(e) => e.target.value && onChange(tx, e.target.value)}
          >
            <option value="">Pick category…</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}
