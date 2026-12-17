"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/session";
import { api } from "@/lib/api";

type ComplianceMetric = {
  totalApplicable: number;
  count100: number;
  count50: number;
  count0: number;
  pct100: number;
  pct50: number;
  pct0: number;
};

type GroupedMetric = {
  key: string;
  label: string;
  totalApplicable: number;
  count100: number;
  count50: number;
  count0: number;
  pct100: number;
  pct50: number;
  pct0: number;
};

type OutstandingGapTask = {
  gapId: number;
  gapNo: string;
  regulationId?: number;
  legalNumber: string;
  regulationTitle: string;
  siteCode: string;
  categoryCode: string;
  workflowStatus: string;
  taskType:
  | "DRAFT"
  | "RETURNED_DRAFT"
  | "SUPERVISOR_VERIFICATION"
  | "ACTION_PLAN"
  | "STAFF_REVIEW"
  | "CLOSED_CYCLE";
  returnNotes: string;
  returnedByName: string;
  returnedAt: string | null;
  submittedAt: string | null;
  updatedAt: string;
};

type DashboardData = {
  overallCompliance: ComplianceMetric;
  activeRegulations: number;
  pendingApprovals: number;
  overdueActionPlans: number;
  bySite: GroupedMetric[];
  byCategory: GroupedMetric[];
  userPendingApprovals: any[];
  userOutstandingPlans: any[];
  userOutstandingDocs: OutstandingGapTask[];
  userExecutionVerifications: any[];
};

const SITE_THEME: Record<string, { color: string; bg: string; border: string }> = {
  CKR: { color: "#059669", bg: "#ecfdf5", border: "#a7f3d0" },
  PLG: { color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe" },
  SFL: { color: "#7c3aed", bg: "#f5f3ff", border: "#ddd6fe" },
};

const CATEGORY_THEME: Record<string, { badge: string; gradient: string; soft: string; text: string }> = {
  QU: { badge: "#059669", gradient: "linear-gradient(90deg, #059669, #34d399)", soft: "#ecfdf5", text: "#047857" },
  HE: { badge: "#0284c7", gradient: "linear-gradient(90deg, #0284c7, #38bdf8)", soft: "#f0f9ff", text: "#0369a1" },
  SA: { badge: "#d97706", gradient: "linear-gradient(90deg, #d97706, #fbbf24)", soft: "#fffbeb", text: "#b45309" },
  EN: { badge: "#0d9488", gradient: "linear-gradient(90deg, #0d9488, #2dd4bf)", soft: "#f0fdfa", text: "#0f766e" },
  MG: { badge: "#4f46e5", gradient: "linear-gradient(90deg, #4f46e5, #818cf8)", soft: "#eef2ff", text: "#4338ca" },
  HS: { badge: "#9333ea", gradient: "linear-gradient(90deg, #9333ea, #c084fc)", soft: "#faf5ff", text: "#7e22ce" },
};

export default function HomePage() {
  const { me } = useSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [siteFilter, setSiteFilter] = useState<string>("");
  const [catFilter, setCatFilter] = useState<string>("");
  const [sites, setSites] = useState<{ id: number; code: string; name: string }[]>([]);
  const [categories, setCategories] = useState<{ id: number; code: string; name: string }[]>([]);

  useEffect(() => {
    Promise.all([
      api<{ id: number; code: string; name: string }[]>("/api/sites"),
      api<{ id: number; code: string; name: string }[]>("/api/categories"),
    ])
      .then(([sList, cList]) => {
        setSites(sList || []);
        setCategories(cList || []);
      })
      .catch(() => {
        setSites([]);
        setCategories([]);
      });
  }, []);

  const loadData = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (siteFilter) params.set("siteId", siteFilter);
    if (catFilter) params.set("categoryId", catFilter);
    api<DashboardData>(`/api/dashboard?${params.toString()}`)
      .then((d) => setData(d))
      .catch(() => { })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [siteFilter, catFilter]);

  if (!me) return null;

  const oc = data?.overallCompliance;
  const totalApp = oc?.totalApplicable ?? 0;
  const c100 = oc?.count100 ?? 0;
  const c50 = oc?.count50 ?? 0;
  const c0 = oc?.count0 ?? 0;
  const cPending = Math.max(0, totalApp - c100 - c50 - c0);
  const pctPending = totalApp > 0 ? (cPending / totalApp) * 100 : 0;

  // SVG Donut ring geometry
  const donutRadius = 60;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutSegments = (() => {
    if (totalApp <= 0) return [];
    const parts = [
      { key: "100", value: c100, color: "#10b981", label: "Comply (100%)" },
      { key: "50", value: c50, color: "#f59e0b", label: "Partially Comply (50%)" },
      { key: "0", value: c0, color: "#f43f5e", label: "Not Comply (0%)" },
      { key: "pending", value: cPending, color: "#cbd5e1", label: "In Review / Draft" },
    ].filter((p) => p.value > 0);
    let offset = 0;
    return parts.map((p) => {
      const frac = p.value / totalApp;
      const len = frac * donutCirc;
      const seg = { ...p, dashArray: `${len} ${donutCirc - len}`, dashOffset: -offset };
      offset += len;
      return seg;
    });
  })();

  const siteList = data?.bySite || [];
  const categoryList = data?.byCategory || [];

  return (
    <main className="page">
      <div className="toolbar" style={{ alignItems: "flex-start", marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="muted" style={{ margin: "0.2rem 0 0" }}>
            Real-time compliance monitoring across Cikarang, Pulogadung, and Saka Farma Laboratories sites.
          </p>
        </div>
        <div className="filter-group">
          <select
            className="filter-select"
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
          >
            <option value="">All Sites</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} - {s.name}
              </option>
            ))}
          </select>
          <select
            className="filter-select"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} ({c.name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Colorful Executive KPI Cards (3 on top, 3 on bottom) */}
      <div className="stat-grid-dashboard">
        <div className="stat-card stat-card-accent kpi-emerald">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Comply (100%)</div>
              <div className="stat-value">
                {loading ? "..." : `${(oc?.pct100 ?? 0).toFixed(1)}%`}
              </div>
            </div>
            <div className="stat-icon-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
            </div>
          </div>
          <div className="stat-sub">
            <strong>{c100}</strong> of {totalApp} applicable clauses
          </div>
          <div className="progress-bar" style={{ height: "6px" }}>
            <div className="progress-fill progress-fill-ok" style={{ width: `${oc?.pct100 ?? 0}%` }} />
          </div>
        </div>

        <div className="stat-card stat-card-accent kpi-amber">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Partially Comply (50%)</div>
              <div className="stat-value">
                {loading ? "..." : `${(oc?.pct50 ?? 0).toFixed(1)}%`}
              </div>
            </div>
            <div className="stat-icon-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>
          <div className="stat-sub">
            <strong>{c50}</strong> clauses requiring action plan
          </div>
          <div className="progress-bar" style={{ height: "6px" }}>
            <div className="progress-fill progress-fill-warn" style={{ width: `${oc?.pct50 ?? 0}%` }} />
          </div>
        </div>

        <div className="stat-card stat-card-accent kpi-rose">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Not Comply (0%)</div>
              <div className="stat-value">
                {loading ? "..." : `${(oc?.pct0 ?? 0).toFixed(1)}%`}
              </div>
            </div>
            <div className="stat-icon-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
          </div>
          <div className="stat-sub">
            <strong>{c0}</strong> clauses requiring full corrective plan
          </div>
          <div className="progress-bar" style={{ height: "6px" }}>
            <div className="progress-fill progress-fill-err" style={{ width: `${oc?.pct0 ?? 0}%` }} />
          </div>
        </div>

        <div className="stat-card stat-card-accent kpi-blue">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Active Regulations</div>
              <div className="stat-value">{loading ? "..." : data?.activeRegulations ?? 0}</div>
            </div>
            <div className="stat-icon-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </div>
          </div>
          <div className="stat-sub">Under gap analysis / execution</div>
        </div>

        <div className="stat-card stat-card-accent kpi-violet">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Pending Approvals</div>
              <div className="stat-value">
                {loading ? "..." : data?.pendingApprovals ?? 0}
              </div>
            </div>
            <div className="stat-icon-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 11 12 14 22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
          </div>
          <div className="stat-sub">Awaiting your electronic review</div>
        </div>

        <div className="stat-card stat-card-accent kpi-orange">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Overdue Action Plans</div>
              <div className="stat-value">
                {loading ? "..." : data?.overdueActionPlans ?? 0}
              </div>
            </div>
            <div className="stat-icon-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
          </div>
          <div className="stat-sub">Past completion due date</div>
        </div>
      </div>

      {/* Visual Analytics Row: Overall Donut Chart + Compliance by Site Grouped Bar Chart */}
      <div className="dash-charts-top">
        <section className="card">
          <div className="chart-card-head">
            <div>
              <h2>Compliance Distribution</h2>
              <p className="muted small" style={{ margin: "0.15rem 0 0" }}>
                Breakdown of all applicable regulatory clauses.
              </p>
            </div>
          </div>

          <div className="donut-wrap">
            <svg viewBox="0 0 160 160" width="164" height="164" role="img" aria-label="Overall compliance donut chart">
              <circle cx="80" cy="80" r={donutRadius} fill="none" stroke="#e2e8f0" strokeWidth="18" />
              {donutSegments.map((seg) => (
                <circle
                  key={seg.key}
                  cx="80"
                  cy="80"
                  r={donutRadius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  transform="rotate(-90 80 80)"
                >
                  <title>{`${seg.label}: ${seg.value} clauses`}</title>
                </circle>
              ))}
              <text x="80" y="75" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f172a">
                {loading ? "…" : `${(oc?.pct100 ?? 0).toFixed(0)}%`}
              </text>
              <text x="80" y="94" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#64748b">
                COMPLY 100%
              </text>
            </svg>

            <div className="donut-legend-list">
              <div className="donut-legend-row">
                <span className="chart-legend-item">
                  <span className="chart-legend-dot" style={{ background: "#10b981" }} />
                  Comply (100%)
                </span>
                <strong style={{ color: "#047857" }}>
                  {c100} ({(oc?.pct100 ?? 0).toFixed(1)}%)
                </strong>
              </div>
              <div className="donut-legend-row">
                <span className="chart-legend-item">
                  <span className="chart-legend-dot" style={{ background: "#f59e0b" }} />
                  Partial (50%)
                </span>
                <strong style={{ color: "#b45309" }}>
                  {c50} ({(oc?.pct50 ?? 0).toFixed(1)}%)
                </strong>
              </div>
              <div className="donut-legend-row">
                <span className="chart-legend-item">
                  <span className="chart-legend-dot" style={{ background: "#f43f5e" }} />
                  Not Comply (0%)
                </span>
                <strong style={{ color: "#be123c" }}>
                  {c0} ({(oc?.pct0 ?? 0).toFixed(1)}%)
                </strong>
              </div>
              {cPending > 0 && (
                <div className="donut-legend-row">
                  <span className="chart-legend-item">
                    <span className="chart-legend-dot" style={{ background: "#cbd5e1" }} />
                    In Review / Draft
                  </span>
                  <strong style={{ color: "#475569" }}>
                    {cPending} ({pctPending.toFixed(1)}%)
                  </strong>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="chart-card-head">
            <div>
              <h2>Compliance by Site</h2>
              <p className="muted small" style={{ margin: "0.15rem 0 0" }}>
                Comparison of 100%, 50%, and 0% clause compliance across sites.
              </p>
            </div>
            <div className="chart-legend">
              <span className="chart-legend-item">
                <span className="chart-legend-dot" style={{ background: "#10b981" }} /> 100%
              </span>
              <span className="chart-legend-item">
                <span className="chart-legend-dot" style={{ background: "#f59e0b" }} /> 50%
              </span>
              <span className="chart-legend-item">
                <span className="chart-legend-dot" style={{ background: "#f43f5e" }} /> 0%
              </span>
            </div>
          </div>

          {siteList.length === 0 ? (
            <p className="muted small">No site data available.</p>
          ) : (
            <>
              <svg viewBox="0 0 460 190" width="100%" height="190" role="img" aria-label="Compliance by site vertical bar chart">
                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = 152 - (tick / 100) * 124;
                  return (
                    <g key={tick}>
                      <line x1="36" y1={y} x2="448" y2={y} stroke="#e2e8f0" strokeDasharray={tick === 0 ? undefined : "4 3"} strokeWidth="1" />
                      <text x="30" y={y + 3.5} textAnchor="end" fontSize="10" fill="#64748b">
                        {tick}%
                      </text>
                    </g>
                  );
                })}
                {siteList.map((s, idx) => {
                  const groupW = 408 / Math.max(1, siteList.length);
                  const cx = 38 + groupW * idx + groupW / 2;
                  const barW = 24;
                  const gap = 6;
                  const h100 = (s.pct100 / 100) * 124;
                  const h50 = (s.pct50 / 100) * 124;
                  const h0 = (s.pct0 / 100) * 124;
                  const x100 = cx - barW * 1.5 - gap;
                  const x50 = cx - barW / 2;
                  const x0 = cx + barW / 2 + gap;
                  const stTheme = SITE_THEME[s.key] || { color: "#059669", bg: "#ecfdf5", border: "#a7f3d0" };
                  return (
                    <g key={s.key}>
                      {/* 100% bar */}
                      <rect x={x100} y={152 - h100} width={barW} height={Math.max(2, h100)} rx="5" fill="#10b981">
                        <title>{`${s.key} Comply 100%: ${s.pct100.toFixed(1)}% (${s.count100}/${s.totalApplicable})`}</title>
                      </rect>
                      {s.pct100 > 0 && (
                        <text x={x100 + barW / 2} y={147 - h100} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#047857">
                          {s.pct100.toFixed(0)}%
                        </text>
                      )}

                      {/* 50% bar */}
                      <rect x={x50} y={152 - h50} width={barW} height={Math.max(2, h50)} rx="5" fill="#f59e0b">
                        <title>{`${s.key} Partially Comply 50%: ${s.pct50.toFixed(1)}% (${s.count50}/${s.totalApplicable})`}</title>
                      </rect>
                      {s.pct50 > 0 && (
                        <text x={x50 + barW / 2} y={147 - h50} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309">
                          {s.pct50.toFixed(0)}%
                        </text>
                      )}

                      {/* 0% bar */}
                      <rect x={x0} y={152 - h0} width={barW} height={Math.max(2, h0)} rx="5" fill="#f43f5e">
                        <title>{`${s.key} Not Comply 0%: ${s.pct0.toFixed(1)}% (${s.count0}/${s.totalApplicable})`}</title>
                      </rect>
                      {s.pct0 > 0 && (
                        <text x={x0 + barW / 2} y={147 - h0} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#be123c">
                          {s.pct0.toFixed(0)}%
                        </text>
                      )}

                      {/* Site label */}
                      <text x={cx} y="170" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={stTheme.color}>
                        {s.key}
                      </text>
                      <text x={cx} y="183" textAnchor="middle" fontSize="9.2" fill="#64748b">
                        {s.count100}/{s.totalApplicable} comply
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="site-chart-grid">
                {siteList.map((s) => {
                  const stTheme = SITE_THEME[s.key] || { color: "#059669", bg: "#ecfdf5", border: "#a7f3d0" };
                  return (
                    <div
                      key={s.key}
                      className="site-mini-card"
                      style={{ borderLeft: `3.5px solid ${stTheme.color}`, background: stTheme.bg }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong style={{ color: stTheme.color, fontSize: "0.84rem" }}>{s.key}</strong>
                        <strong style={{ fontSize: "0.86rem", color: "#0f172a" }}>{s.pct100.toFixed(1)}%</strong>
                      </div>
                      <div className="muted" style={{ fontSize: "0.73rem", marginTop: "0.15rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={s.label}>
                        {s.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Main Lower Grid: Compliance by Category Chart + My Tasks / Approvals / Execution */}
      <div className="dash-main-grid">
        {/* Compliance by Regulation Category */}
        <section className="card">
          <div className="chart-card-head">
            <div>
              <h2>Compliance by Regulation Category</h2>
              <p className="muted small" style={{ margin: "0.15rem 0 0" }}>
                Fulfillment performance across Quality, Health, Safety, Environment, Manufacturing, and Halal.
              </p>
            </div>
          </div>

          <div className="cat-bar-list">
            {categoryList.map((cat) => {
              const ct = CATEGORY_THEME[cat.key] || {
                badge: "#059669",
                gradient: "linear-gradient(90deg, #059669, #34d399)",
                soft: "#ecfdf5",
                text: "#047857",
              };
              return (
                <div key={cat.key} className="cat-bar-row" style={{ borderLeft: `3.5px solid ${ct.badge}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span className="cat-pill-code" style={{ background: ct.badge }}>
                        {cat.key}
                      </span>
                      <strong style={{ fontSize: "0.88rem" }}>{cat.label}</strong>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <span
                        className="badge"
                        style={{ background: ct.soft, color: ct.text, fontWeight: 700, fontSize: "0.76rem" }}
                      >
                        {cat.pct100.toFixed(1)}% Comply
                      </span>
                      <span className="muted small">
                        ({cat.count100}/{cat.totalApplicable})
                      </span>
                    </div>
                  </div>

                  <div className="cat-stacked-bar">
                    <div
                      className="cat-seg"
                      style={{ width: `${cat.pct100}%`, background: ct.gradient }}
                      title={`${cat.key} Comply 100%: ${cat.count100} (${cat.pct100.toFixed(1)}%)`}
                    />
                    <div
                      className="cat-seg"
                      style={{ width: `${cat.pct50}%`, background: "linear-gradient(90deg, #f59e0b, #fbbf24)" }}
                      title={`${cat.key} Partially Comply 50%: ${cat.count50} (${cat.pct50.toFixed(1)}%)`}
                    />
                    <div
                      className="cat-seg"
                      style={{ width: `${cat.pct0}%`, background: "linear-gradient(90deg, #e11d48, #fb7185)" }}
                      title={`${cat.key} Not Comply 0%: ${cat.count0} (${cat.pct0.toFixed(1)}%)`}
                    />
                  </div>

                  <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", fontSize: "0.73rem", color: "var(--muted)" }}>
                    <span>
                      <strong style={{ color: ct.text }}>100%:</strong> {cat.count100}
                    </span>
                    <span>
                      <strong style={{ color: "#b45309" }}>50%:</strong> {cat.count50}
                    </span>
                    <span>
                      <strong style={{ color: "#be123c" }}>0%:</strong> {cat.count0}
                    </span>
                    <span style={{ marginLeft: "auto" }}>
                      Total: <strong>{cat.totalApplicable}</strong> clauses
                    </span>
                  </div>
                </div>
              );
            })}
            {categoryList.length === 0 && (
              <p className="muted small">No category data available.</p>
            )}
          </div>
        </section>

        {/* My Tasks: My Outstanding (Draft / Returned / Verification / Execution) & Pending Approvals */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {(me.user.role === "CO_GAP_STAFF" ||
            me.user.role === "CO_GAP_SUPERVISOR" ||
            me.user.role === "PIC_AREA" ||
            (data?.userOutstandingDocs && data.userOutstandingDocs.length > 0)) && (
              <section className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <h2>My Outstanding</h2>
                  <Link
                    href="/gap-analysis"
                    className="btn btn-ghost"
                    style={{ fontSize: "0.8rem", minHeight: "32px", padding: "0 0.6rem" }}
                  >
                    View All
                  </Link>
                </div>

                {(() => {
                  const docs = data?.userOutstandingDocs || [];
                  const execVerifs = data?.userExecutionVerifications || [];
                  const totalItems = docs.length + execVerifs.length;

                  if (totalItems === 0) {
                    return (
                      <p className="muted small">
                        {me.user.role === "CO_GAP_SUPERVISOR"
                          ? "No outstanding documents or action plans waiting for verification."
                          : me.user.role === "CO_GAP_STAFF"
                            ? "No drafts or returned documents waiting to be worked on."
                            : me.user.role === "PIC_AREA"
                              ? "No documents waiting for Action Plan submission."
                              : "No outstanding tasks."}
                      </p>
                    );
                  }

                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                      {docs.slice(0, 5).map((d) => {
                        const isReturned = d.taskType === "RETURNED_DRAFT";
                        const isSupVerify = d.taskType === "SUPERVISOR_VERIFICATION";
                        const isStaffReview = d.taskType === "STAFF_REVIEW";
                        const isActionPlan = d.taskType === "ACTION_PLAN";
                        const badgeClass = isReturned
                          ? "badge-err"
                          : isSupVerify || isStaffReview
                            ? "badge-warn"
                            : "badge-info";
                        const badgeText = isReturned
                          ? "Returned by Supervisor"
                          : isSupVerify
                            ? "Submitted for Verification"
                            : isStaffReview
                              ? "Action Plan Check"
                              : isActionPlan
                                ? "Action Plan Needed"
                                : "Draft";
                        const actionLabel = isSupVerify
                          ? "Verify Document"
                          : isReturned
                            ? "Fix Return"
                            : isStaffReview
                              ? "Check Action Plan"
                              : isActionPlan
                                ? "Fill Action Plan"
                                : "Continue Draft";

                        return (
                          <div
                            key={`doc-${d.gapId}`}
                            style={{
                              padding: "0.75rem",
                              border: `1px solid ${isReturned ? "var(--err-border)" : "var(--border)"}`,
                              borderRadius: "8px",
                              background: isReturned ? "var(--err-bg)" : "var(--surface)",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                              <span className={`badge ${badgeClass}`}>{badgeText}</span>
                              <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                                {d.siteCode} • {d.categoryCode}
                              </span>
                            </div>
                            <div style={{ fontWeight: 700, marginTop: "0.35rem" }}>{d.gapNo}</div>
                            <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                              {d.legalNumber} — {d.regulationTitle}
                            </div>
                            {(isReturned || isActionPlan) && d.returnNotes && (
                              <div
                                style={{
                                  marginTop: "0.4rem",
                                  padding: "0.45rem 0.6rem",
                                  borderRadius: "6px",
                                  background: "#fcf6e4",
                                  color: "#7d5a00",
                                  fontSize: "0.8rem",
                                }}
                              >
                                <strong>Revision Notes{d.returnedByName ? ` (${d.returnedByName})` : ""}:</strong>{" "}
                                {d.returnNotes}
                              </div>
                            )}
                            <div style={{ marginTop: "0.55rem" }}>
                              <Link
                                href={`/gap-analysis/${d.gapId}?from=/home`}
                                className="btn btn-primary"
                                style={{ minHeight: "30px", fontSize: "0.8rem", padding: "0 0.75rem" }}
                              >
                                {actionLabel}
                              </Link>
                            </div>
                          </div>
                        );
                      })}

                      {execVerifs.slice(0, 5).map((p) => (
                        <div
                          key={`exec-${p.actionPlanId}`}
                          style={{
                            padding: "0.75rem",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                            background: "var(--surface)",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                            <span className="badge badge-warn">
                              {p.executionStatus === "PENDING_VERIFICATION"
                                ? "Execution Verification (Stage 2)"
                                : "Due Date Change Request"}
                            </span>
                            <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                              {p.siteCode} • {p.deptCode}
                            </span>
                          </div>
                          <div style={{ fontWeight: 700, marginTop: "0.35rem" }}>
                            {p.gapNo} — Clause {p.clauseNo}
                          </div>
                          <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                            PIC: <strong>{p.picName}</strong> • {p.planText}
                          </div>
                          {p.closeDate && (
                            <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: "0.2rem" }}>
                              Close Date: {new Date(p.closeDate).toLocaleDateString()}
                              {p.leadTimeDays !== null ? ` (Lead time: ${p.leadTimeDays} day)` : ""}
                            </div>
                          )}
                          <div style={{ marginTop: "0.55rem" }}>
                            <Link
                              href={`/execution?openPlanId=${p.actionPlanId}&action=${p.executionStatus === "PENDING_VERIFICATION" ? "verify" : "verify_due"
                                }`}
                              className="btn btn-primary"
                              style={{ minHeight: "30px", fontSize: "0.8rem", padding: "0 0.75rem" }}
                            >
                              {p.executionStatus === "PENDING_VERIFICATION"
                                ? "Verify Action Plan"
                                : "Verify Due Date"}
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </section>
            )}

          {(data?.userPendingApprovals?.length || 0) > 0 ||
            (me.user.role !== "CO_GAP_STAFF" && me.user.role !== "CO_GAP_SUPERVISOR" && me.user.role !== "PIC_AREA") ? (
            <section className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <h2>My Pending Approvals</h2>
                <Link href="/approvals" className="btn btn-ghost" style={{ fontSize: "0.8rem", minHeight: "32px", padding: "0 0.6rem" }}>
                  View All
                </Link>
              </div>
              {data?.userPendingApprovals && data.userPendingApprovals.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  {data.userPendingApprovals.slice(0, 4).map((a) => (
                    <div
                      key={a.approvalId}
                      style={{
                        padding: "0.75rem",
                        border: "1px solid var(--border)",
                        borderRadius: "8px",
                        background: "var(--surface)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span className="badge badge-info">{a.stage}</span>
                        <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{a.siteCode}</span>
                      </div>
                      <div style={{ fontWeight: 600, marginTop: "0.3rem" }}>{a.gapNo}</div>
                      <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>{a.regulationTitle}</div>
                      <div style={{ marginTop: "0.5rem" }}>
                        <Link href={`/approvals`} className="btn btn-primary" style={{ minHeight: "30px", fontSize: "0.8rem", padding: "0 0.75rem" }}>
                          Review & Sign
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted small">No pending approval requests assigned to you.</p>
              )}
            </section>
          ) : null}

          {me.user.role === "PIC_AREA" && (
            <section className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <h2>Action Plan Execution</h2>
                <Link href="/execution" className="btn btn-ghost" style={{ fontSize: "0.8rem", minHeight: "32px", padding: "0 0.6rem" }}>
                  View All
                </Link>
              </div>
              {data?.userOutstandingPlans && data.userOutstandingPlans.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  {data.userOutstandingPlans.slice(0, 4).map((p) => (
                    <div
                      key={p.actionPlanId}
                      style={{
                        padding: "0.75rem",
                        border: "1px solid var(--border)",
                        borderRadius: "8px",
                        background: "var(--surface)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span className={`badge ${p.monitoringStatus === "Overdue" ? "badge-err" : "badge-warn"}`}>
                          {p.monitoringStatus} {p.overdueDays > 0 ? `(${p.overdueDays}d)` : ""}
                        </span>
                        <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                          Due: {new Date(p.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, marginTop: "0.3rem" }}>
                        {p.gapNo} — Clause {p.clauseNo}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "var(--muted)", margin: "0.2rem 0 0.5rem" }}>
                        {p.planText}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                        <span
                          className={`badge ${p.executionStatus === "VERIFIED"
                            ? "badge-ok"
                            : p.executionStatus === "PENDING_VERIFICATION"
                              ? "badge-warn"
                              : "badge-info"
                            }`}
                        >
                          {p.executionStatus === "VERIFIED"
                            ? "Verified (Stage 2)"
                            : p.executionStatus === "PENDING_VERIFICATION"
                              ? "Completed – Submit for Verification"
                              : "In Progress"}
                        </span>
                        <Link
                          href={`/execution?openPlanId=${p.actionPlanId}&action=update`}
                          className="btn btn-primary"
                          style={{ minHeight: "28px", fontSize: "0.78rem", padding: "0 0.65rem" }}
                        >
                          Open Execution
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted small">No outstanding action plans assigned to you.</p>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}