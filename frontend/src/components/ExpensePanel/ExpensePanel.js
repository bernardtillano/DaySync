import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiUpload, FiLock, FiAlertCircle } from "react-icons/fi";

import { api } from "../../api";
import DonutChart from "./DonutChart";
import UncategorizedList from "./UncategorizedList";
import "./ExpensePanel.css";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(monthStr) {
  const [y, m] = monthStr.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function fmtCurrency(n) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

export default function ExpensePanel({ onLock }) {
  const [month] = useState(currentMonth());
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [uncategorized, setUncategorized] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploadMsg, setUploadMsg] = useState(null);
  const fileInputRef = useRef(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, c, tx] = await Promise.all([
        api.summary(month),
        api.categories(),
        api.transactions({ month, category: "" }),
      ]);
      setSummary(s);
      setCategories(c.categories || []);
      setUncategorized(tx.transactions || []);
    } catch (e) {
      setError(e.message || "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadMsg("Uploading…");
    try {
      const res = await api.uploadCsv(file);
      setUploadMsg(
        `Imported ${res.inserted} new, skipped ${res.duplicates} duplicate${
          res.duplicates === 1 ? "" : "s"
        }.`
      );
      await refresh();
    } catch (err) {
      setUploadMsg(`Upload failed: ${err.message}`);
    } finally {
      setTimeout(() => setUploadMsg(null), 4500);
    }
  }

  async function updateCategory(tx, category) {
    const previous = uncategorized;
    setUncategorized((rows) => rows.filter((r) => r.id !== tx.id));
    try {
      await api.updateTransaction(tx.id, { category });
      await refresh();
    } catch (err) {
      setUncategorized(previous);
      setError(`Could not update: ${err.message}`);
    }
  }

  const categoryData = useMemo(
    () => (summary?.categories || []).filter((c) => c.total > 0),
    [summary]
  );

  return (
    <div className="expense">
      <header className="expense__header">
        <div className="expense__title">{monthLabel(month)}</div>
        <div className="expense__actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Upload CSV"
            aria-label="Upload CSV"
          >
            <FiUpload />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onLock}
            title="Lock"
            aria-label="Lock"
          >
            <FiLock />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFile}
            style={{ display: "none" }}
          />
        </div>
      </header>

      {uploadMsg && <div className="expense__notice">{uploadMsg}</div>}
      {error && (
        <div className="expense__notice expense__notice--err">
          <FiAlertCircle /> {error}
        </div>
      )}

      <div className="expense__cards">
        <div className="card card--spent">
          <div className="card__label">Spent</div>
          <div className="card__value">{fmtCurrency(summary?.spent)}</div>
        </div>
        <div className="card card--income">
          <div className="card__label">Income</div>
          <div className="card__value">{fmtCurrency(summary?.income)}</div>
        </div>
      </div>

      <section className="expense__section">
        <div className="section__title">By category</div>
        {loading && !summary ? (
          <div className="expense__empty">Loading…</div>
        ) : categoryData.length === 0 ? (
          <div className="expense__empty">
            No spending yet this month. Upload a CSV to get started.
          </div>
        ) : (
          <DonutChart data={categoryData} />
        )}
      </section>

      {uncategorized.length > 0 && (
        <section className="expense__section">
          <div className="section__title">
            Needs a category ({uncategorized.length})
          </div>
          <UncategorizedList
            transactions={uncategorized}
            categories={categories}
            onChange={updateCategory}
          />
        </section>
      )}
    </div>
  );
}
