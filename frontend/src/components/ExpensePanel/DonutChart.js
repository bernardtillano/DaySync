import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const PALETTE = [
  "#1a73e8",
  "#0b8043",
  "#f4511e",
  "#8e24aa",
  "#f6bf26",
  "#039be5",
  "#e67c73",
  "#33b679",
  "#616161",
];

function fmt(n) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

export default function DonutChart({ data }) {
  const total = data.reduce((sum, d) => sum + d.total, 0);
  return (
    <div className="donut">
      <div className="donut__chart">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="name"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [fmt(value), name]}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                color: "var(--ink)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut__center">
          <div className="donut__center-label">Total</div>
          <div className="donut__center-value">{fmt(total)}</div>
        </div>
      </div>
      <ul className="donut__legend">
        {data.map((d, i) => (
          <li key={d.name}>
            <span
              className="dot-color"
              style={{ background: PALETTE[i % PALETTE.length] }}
            />
            <span className="donut__legend-name">{d.name}</span>
            <span className="donut__legend-value">{fmt(d.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
