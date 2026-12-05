import React, { useState, useEffect } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Gauge,
  Layers,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  TrendingUp,
  Wrench,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_BASE = "http://127.0.0.1:5000/api";

export default function App() {
  // Navigation & Authentication
  const [activeTab, setActiveTab] = useState("dashboard");
  const [token, setToken] = useState(localStorage.getItem("predictx_token"));
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("predictx_user");
    return saved
      ? JSON.parse(saved)
      : { full_name: "Plant Engineer", email: "engineer@predictx.ai" };
  });

  // Login / Register Form State
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("engineer@predictx.ai");
  const [authPass, setAuthPass] = useState("IndustrialAI2026!");
  const [authName, setAuthName] = useState("");
  const [authCompany, setAuthCompany] = useState("");
  const [authError, setAuthError] = useState("");

  // Data States
  const [dashboardData, setDashboardData] = useState(null);
  const [machines, setMachines] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedMachine, setSelectedMachine] = useState(null);
  const [machineDetails, setMachineDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Prediction Form State
  const [predictForm, setPredictForm] = useState({
    air_temperature: 25.2,
    process_temperature: 36.4,
    rotational_speed: 1510,
    torque: 42.5,
    tool_wear: 110,
    vibration: 2.1,
    pressure: 122.5,
  });
  const [predictionResult, setPredictionResult] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);

  // ----------------- AUTHENTICATION ----------------- //

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setLoading(true);
    const endpoint = authMode === "login" ? "/login" : "/register";
    const payload =
      authMode === "login"
        ? { email: authEmail, password: authPass }
        : {
            email: authEmail,
            password: authPass,
            full_name: authName,
            company: authCompany,
          };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed.");

      if (authMode === "login") {
        localStorage.setItem("predictx_token", data.token);
        localStorage.setItem("predictx_user", JSON.stringify(data.user));
        setToken(data.token);
        setCurrentUser(data.user);
      } else {
        alert("Account created. Please log in with your credentials.");
        setAuthMode("login");
      }
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("predictx_token");
    localStorage.removeItem("predictx_user");
    setToken(null);
  };

  // ----------------- DATA FETCHING ----------------- //

  const fetchDashboard = async () => {
    try {
      const res = await fetch(`${API_BASE}/dashboard`);
      const data = await res.json();
      setDashboardData(data);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
  };

  const fetchMachines = async () => {
    try {
      const res = await fetch(`${API_BASE}/machines`);
      const data = await res.json();
      setMachines(data);
    } catch (err) {
      console.error("Machines fetch error:", err);
    }
  };

  const fetchAlerts = async () => {
    try {
      const res = await fetch(`${API_BASE}/alerts`);
      const data = await res.json();
      setAlerts(data);
    } catch (err) {
      console.error("Alerts fetch error:", err);
    }
  };

  const loadMachineDetails = async (mid) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/machines/${mid}`);
      const data = await res.json();
      setMachineDetails(data);
      setSelectedMachine(mid);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resolveAlert = async (id) => {
    try {
      await fetch(`${API_BASE}/alerts/${id}`, { method: "PUT" });
      fetchAlerts();
      fetchDashboard();
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDashboard();
      fetchMachines();
      fetchAlerts();

      if (autoRefresh) {
        const interval = setInterval(() => {
          fetchDashboard();
          fetchMachines();
        }, 12000);
        return () => clearInterval(interval);
      }
    }
  }, [token, autoRefresh]);

  // ----------------- ML PREDICTION HANDLER ----------------- //

  const handlePredictSubmit = async (e) => {
    e.preventDefault();
    setPredictLoading(true);
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(predictForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Inference failed");
      setPredictionResult(data.prediction);
      fetchDashboard(); // sync KPI changes
    } catch (err) {
      alert(err.message);
    } finally {
      setPredictLoading(false);
    }
  };

  // CSV Report Generator
  const downloadReportCSV = async () => {
    const res = await fetch(`${API_BASE}/reports`);
    const data = await res.json();
    const rows = data.fleet_report;
    if (!rows || rows.length === 0) return;

    const headers = Object.keys(rows[0]).join(",");
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers, ...rows.map((r) => Object.values(r).join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `PredictX_Fleet_Audit_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ----------------- AUTH VIEW ----------------- //

  if (!token) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center px-4">
        <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-2xl border border-navy-700">
          <div className="flex items-center justify-center space-x-3 mb-8">
            <div className="p-3 bg-brand-blue/20 rounded-xl border border-brand-blue/40 text-brand-accent">
              <Cpu className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                PredictX <span className="text-brand-accent">AI</span>
              </h1>
              <p className="text-xs text-slate-400">
                Industrial Predictive Maintenance Platform
              </p>
            </div>
          </div>

          <div className="flex border-b border-navy-700 mb-6">
            <button
              onClick={() => setAuthMode("login")}
              className={`flex-1 pb-3 text-sm font-semibold transition-all ${
                authMode === "login"
                  ? "text-brand-accent border-b-2 border-brand-accent"
                  : "text-slate-400"
              }`}
            >
              System Authentication
            </button>
            <button
              onClick={() => setAuthMode("register")}
              className={`flex-1 pb-3 text-sm font-semibold transition-all ${
                authMode === "register"
                  ? "text-brand-accent border-b-2 border-brand-accent"
                  : "text-slate-400"
              }`}
            >
              Register Facility
            </button>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-lg">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Chief Engineer"
                    className="w-full px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Industrial Facility / Company
                  </label>
                  <input
                    type="text"
                    required
                    value={authCompany}
                    onChange={(e) => setAuthCompany(e.target.value)}
                    placeholder="Siemens Turbomachinery Ltd"
                    className="w-full px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Corporate Email
              </label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="engineer@plant.com"
                className="w-full px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={authPass}
                onChange={(e) => setAuthPass(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 mt-2 bg-brand-blue hover:bg-sky-500 font-semibold text-sm text-white rounded-lg transition-all shadow-lg shadow-brand-blue/20 flex justify-center items-center"
            >
              {loading
                ? "Calibrating..."
                : authMode === "login"
                ? "Enter Plant Monitoring Console"
                : "Initialize Plant Profile"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-navy-700 text-center">
            <span className="text-xs text-slate-400">
              Demo access: engineer@predictx.ai / IndustrialAI2026!
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ----------------- MAIN ENTERPRISE INTERFACE ----------------- //

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col md:flex-row text-slate-200">
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-64 bg-navy-900 border-r border-navy-700 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-navy-800 flex items-center space-x-3">
            <div className="p-2 bg-brand-blue/20 rounded-lg text-brand-accent border border-brand-blue/30">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-lg text-white tracking-wide">
                PredictX <span className="text-brand-accent">AI</span>
              </span>
              <span className="block text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                TELEMETRY LIVE
              </span>
            </div>
          </div>

          <nav className="p-4 space-y-1">
            {[
              { id: "dashboard", label: "Fleet Overview", icon: LayoutDashboard },
              { id: "monitoring", label: "Machine Monitoring", icon: Activity },
              { id: "predictor", label: "Failure ML Predictor", icon: Sliders },
              { id: "anomalies", label: "Isolation Forest", icon: Zap },
              { id: "alerts", label: "Alerts & Incidents", icon: AlertTriangle, badge: alerts.filter(a => a.status === "Active").length },
              { id: "reports", label: "Audit Reports", icon: Download },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSelectedMachine(null);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-brand-blue/15 text-brand-accent border border-brand-blue/30"
                      : "text-slate-400 hover:text-white hover:bg-navy-800/60"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge > 0 && (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-navy-800 bg-navy-950/40">
          <div className="flex items-center justify-between">
            <div className="truncate pr-2">
              <p className="text-xs font-semibold text-white truncate">
                {currentUser.full_name}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {currentUser.company}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 text-slate-400 hover:text-rose-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* PRIMARY WORKSPACE */}
      <main className="flex-1 overflow-y-auto max-h-screen p-6 md:p-8 space-y-6">
        {/* TOP BAR */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-navy-800">
          <div>
            <h2 className="text-xl font-bold text-white capitalize">
              {activeTab.replace("-", " ")}
            </h2>
            <p className="text-xs text-slate-400">
              Sensor data stream synced to UCI AI4I standards
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                autoRefresh
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-navy-800 border-navy-700 text-slate-400"
              }`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${autoRefresh ? "animate-spin" : ""}`}
              />
              {autoRefresh ? "Live Sync (12s)" : "Sync Paused"}
            </button>
            <button
              onClick={downloadReportCSV}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-blue/20 hover:bg-brand-blue/30 border border-brand-blue/40 text-brand-accent rounded-lg text-xs font-semibold transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </header>

        {/* ---------------- TAB 1: FLEET OVERVIEW DASHBOARD ---------------- */}
        {activeTab === "dashboard" && dashboardData && (
          <div className="space-y-6">
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                {
                  label: "Total Fleet Machines",
                  val: dashboardData.kpis.total_machines,
                  icon: Layers,
                  color: "text-blue-400",
                  bg: "bg-blue-400/10",
                },
                {
                  label: "Nominal Baseline",
                  val: dashboardData.kpis.normal,
                  icon: CheckCircle2,
                  color: "text-emerald-400",
                  bg: "bg-emerald-400/10",
                },
                {
                  label: "Warning Condition",
                  val: dashboardData.kpis.warning,
                  icon: AlertTriangle,
                  color: "text-amber-400",
                  bg: "bg-amber-400/10",
                },
                {
                  label: "Critical Failure Alert",
                  val: dashboardData.kpis.critical,
                  icon: XCircle,
                  color: "text-rose-400",
                  bg: "bg-rose-400/10",
                },
                {
                  label: "Maint. Interventions",
                  val: dashboardData.kpis.maintenance_required,
                  icon: Wrench,
                  color: "text-indigo-400",
                  bg: "bg-indigo-400/10",
                },
              ].map((k, i) => {
                const Icon = k.icon;
                return (
                  <div
                    key={i}
                    className="glass-panel p-4 rounded-xl border border-navy-700/60 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs text-slate-400 font-medium">
                        {k.label}
                      </p>
                      <p className="text-2xl font-bold text-white mt-1">{k.val}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${k.bg} ${k.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Health Donut + Multi-Parameter Trend */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Fleet Distribution Donut */}
              <div className="glass-panel p-5 rounded-xl border border-navy-700/60">
                <h3 className="text-sm font-semibold text-white mb-2">
                  Machine Fleet Health Breakdown
                </h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboardData.distribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {dashboardData.distribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1C2541",
                          borderColor: "#3A506B",
                          borderRadius: "8px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {dashboardData.distribution.map((d, i) => (
                    <div key={i} className="flex items-center space-x-2 text-xs">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: d.color }}
                      ></span>
                      <span className="text-slate-400">
                        {d.name}: {d.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Multi-Parameter Dynamic Sensor Chart */}
              <div className="glass-panel p-5 rounded-xl border border-navy-700/60 lg:col-span-2">
                <h3 className="text-sm font-semibold text-white mb-2">
                  24-Hour Telemetry Dynamics (Temperature vs Vibration vs Risk)
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dashboardData.performance_trends}>
                      <defs>
                        <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#EF4444" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#233256" />
                      <XAxis dataKey="timestamp" stroke="#94A3B8" />
                      <YAxis stroke="#94A3B8" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1C2541",
                          borderColor: "#3A506B",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="failure_risk_pct"
                        name="Failure Probability %"
                        stroke="#EF4444"
                        fillOpacity={1}
                        fill="url(#colorRisk)"
                      />
                      <Line
                        type="monotone"
                        dataKey="avg_temp"
                        name="Process Temp (°C)"
                        stroke="#0EA5E9"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="avg_vibration"
                        name="Vibration (mm/s)"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Industrial Fleet Status Table */}
            <div className="glass-panel p-5 rounded-xl border border-navy-700/60">
              <h3 className="text-sm font-semibold text-white mb-4">
                Real-Time Machine Telemetry & Risk Index
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-navy-900/80 text-slate-400 uppercase font-semibold">
                    <tr>
                      <th className="p-3">Machine ID</th>
                      <th className="p-3">Specification</th>
                      <th className="p-3">Health Status</th>
                      <th className="p-3">Proc Temp</th>
                      <th className="p-3">Vibration</th>
                      <th className="p-3">Spindle RPM</th>
                      <th className="p-3">Failure Risk</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800">
                    {dashboardData.machines.map((m) => (
                      <tr key={m.id} className="hover:bg-navy-800/40">
                        <td className="p-3 font-semibold text-brand-accent">
                          {m.id}
                        </td>
                        <td className="p-3">
                          <p className="font-medium text-white">{m.name}</p>
                          <p className="text-[10px] text-slate-400">{m.category}</p>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              m.status === "Normal"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : m.status === "Warning"
                                ? "bg-amber-500/20 text-amber-400"
                                : "bg-rose-500/20 text-rose-400"
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono">{m.temperature} °C</td>
                        <td className="p-3 font-mono">{m.vibration} mm/s</td>
                        <td className="p-3 font-mono">{m.rpm}</td>
                        <td className="p-3 font-mono font-semibold">
                          <span
                            className={
                              m.failure_probability > 50
                                ? "text-rose-400"
                                : m.failure_probability > 25
                                ? "text-amber-400"
                                : "text-emerald-400"
                            }
                          >
                            {m.failure_probability}%
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => {
                              setActiveTab("monitoring");
                              loadMachineDetails(m.id);
                            }}
                            className="px-2.5 py-1 bg-navy-800 hover:bg-navy-700 rounded text-brand-accent font-medium transition"
                          >
                            Inspect Telemetry
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 2: MACHINE MONITORING ---------------- */}
        {activeTab === "monitoring" && (
          <div className="space-y-6">
            {!selectedMachine ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {machines.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => loadMachineDetails(m.id)}
                    className="glass-panel p-5 rounded-xl border border-navy-700/70 hover:border-brand-accent/50 cursor-pointer transition-all transform hover:-translate-y-1 shadow-lg"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="text-xs font-mono text-brand-accent font-semibold">
                          {m.id}
                        </span>
                        <h4 className="text-base font-bold text-white mt-0.5">
                          {m.name}
                        </h4>
                        <span className="text-xs text-slate-400">{m.location}</span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                          m.status === "Normal"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : m.status === "Warning"
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-rose-500/20 text-rose-400"
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-navy-800 text-xs">
                      <div>
                        <span className="text-slate-400">Process Temp</span>
                        <p className="font-mono text-white text-sm">
                          {m.process_temperature} °C
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Vibration</span>
                        <p className="font-mono text-white text-sm">
                          {m.vibration} mm/s
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Rotational Speed</span>
                        <p className="font-mono text-white text-sm">
                          {m.rotational_speed} RPM
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Hydraulic Press.</span>
                        <p className="font-mono text-white text-sm">
                          {m.pressure} bar
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : machineDetails ? (
              <div className="space-y-6">
                <button
                  onClick={() => setSelectedMachine(null)}
                  className="px-3 py-1.5 bg-navy-800 hover:bg-navy-700 text-slate-300 text-xs rounded-lg transition"
                >
                  ← Back to Machine List
                </button>

                <div className="glass-panel p-6 rounded-xl border border-navy-700/60 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <span className="text-xs text-brand-accent font-mono">
                      {machineDetails.machine.id} • {machineDetails.machine.category}
                    </span>
                    <h3 className="text-2xl font-bold text-white mt-1">
                      {machineDetails.machine.name}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Located at: {machineDetails.machine.location} • Operating Hours:{" "}
                      {machineDetails.machine.operating_hours} hrs
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs text-slate-400">
                        Random Forest Health Status
                      </span>
                      <p
                        className={`text-lg font-bold ${
                          machineDetails.ml_evaluation.health_status === "Normal"
                            ? "text-emerald-400"
                            : machineDetails.ml_evaluation.health_status === "Warning"
                            ? "text-amber-400"
                            : "text-rose-400"
                        }`}
                      >
                        {machineDetails.ml_evaluation.health_status}
                      </p>
                    </div>
                    <div className="text-right pl-4 border-l border-navy-700">
                      <span className="text-xs text-slate-400">
                        Failure Probability
                      </span>
                      <p className="text-lg font-bold text-brand-accent">
                        {machineDetails.ml_evaluation.failure_probability}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Telemetry Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-panel p-5 rounded-xl border border-navy-700">
                    <h4 className="text-sm font-semibold text-white mb-2">
                      Thermal Dynamics Profile (24-Hour)
                    </h4>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={machineDetails.history}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#233256" />
                          <XAxis dataKey="timestamp" stroke="#94A3B8" />
                          <YAxis stroke="#94A3B8" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#1C2541",
                              borderColor: "#3A506B",
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="temperature"
                            stroke="#0EA5E9"
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="glass-panel p-5 rounded-xl border border-navy-700">
                    <h4 className="text-sm font-semibold text-white mb-2">
                      Dynamic Vibration Envelope (mm/s)
                    </h4>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={machineDetails.history}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#233256" />
                          <XAxis dataKey="timestamp" stroke="#94A3B8" />
                          <YAxis stroke="#94A3B8" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#1C2541",
                              borderColor: "#3A506B",
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="vibration"
                            stroke="#EF4444"
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Actionable Recommendations */}
                <div className="glass-panel p-5 rounded-xl border border-navy-700">
                  <h4 className="text-sm font-semibold text-white mb-3">
                    Automated Engineering Prescriptions & Preventive Actions
                  </h4>
                  <ul className="space-y-2">
                    {machineDetails.ml_evaluation.recommendations.map((rec, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-xs text-slate-300 bg-navy-900/60 p-3 rounded-lg border border-navy-800"
                      >
                        <ShieldCheck className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* ---------------- TAB 3: MACHINE LEARNING PREDICTOR ---------------- */}
        {activeTab === "predictor" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sensor Input Console */}
            <div className="lg:col-span-6 glass-panel p-6 rounded-xl border border-navy-700/80">
              <h3 className="text-base font-bold text-white mb-1">
                Calibrated AI4I Sensor Input Console
              </h3>
              <p className="text-xs text-slate-400 mb-6">
                Feed multi-axis sensor values into the trained Random Forest and
                Isolation Forest estimators.
              </p>

              <form onSubmit={handlePredictSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300">
                      Air Temperature (°C)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={predictForm.air_temperature}
                      onChange={(e) =>
                        setPredictForm({
                          ...predictForm,
                          air_temperature: parseFloat(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300">
                      Process Temperature (°C)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={predictForm.process_temperature}
                      onChange={(e) =>
                        setPredictForm({
                          ...predictForm,
                          process_temperature: parseFloat(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300">
                      Rotational Speed (RPM)
                    </label>
                    <input
                      type="number"
                      value={predictForm.rotational_speed}
                      onChange={(e) =>
                        setPredictForm({
                          ...predictForm,
                          rotational_speed: parseFloat(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300">
                      Torque (Nm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={predictForm.torque}
                      onChange={(e) =>
                        setPredictForm({
                          ...predictForm,
                          torque: parseFloat(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300">
                      Tool Wear (minutes)
                    </label>
                    <input
                      type="number"
                      value={predictForm.tool_wear}
                      onChange={(e) =>
                        setPredictForm({
                          ...predictForm,
                          tool_wear: parseFloat(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300">
                      Vibration (mm/s)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={predictForm.vibration}
                      onChange={(e) =>
                        setPredictForm({
                          ...predictForm,
                          vibration: parseFloat(e.target.value),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300">
                    Hydraulic Pressure (bar)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={predictForm.pressure}
                    onChange={(e) =>
                      setPredictForm({
                        ...predictForm,
                        pressure: parseFloat(e.target.value),
                      })
                    }
                    className="w-full mt-1 px-3 py-2 bg-navy-900 border border-navy-700 rounded-lg text-sm text-white focus:outline-none focus:border-brand-accent"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={predictLoading}
                    className="w-full py-3 bg-brand-blue hover:bg-sky-500 font-bold text-white rounded-lg transition shadow-lg shadow-brand-blue/20 text-sm flex justify-center items-center gap-2"
                  >
                    <Gauge className="w-4 h-4" />
                    {predictLoading
                      ? "Running AI Model Inference..."
                      : "ANALYZE MACHINE HEALTH"}
                  </button>
                </div>
              </form>
            </div>

            {/* Inference Results Screen */}
            <div className="lg:col-span-6 space-y-6">
              {predictionResult ? (
                <div className="glass-panel p-6 rounded-xl border border-navy-700/80 space-y-6">
                  <div className="flex justify-between items-center border-b border-navy-800 pb-4">
                    <div>
                      <span className="text-xs text-slate-400">Diagnosis Status</span>
                      <h4
                        className={`text-2xl font-black ${
                          predictionResult.health_status === "Normal"
                            ? "text-emerald-400"
                            : predictionResult.health_status === "Warning"
                            ? "text-amber-400"
                            : "text-rose-400"
                        }`}
                      >
                        {predictionResult.health_status.toUpperCase()}
                      </h4>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-slate-400">
                        Failure Probability
                      </span>
                      <p className="text-3xl font-extrabold text-white">
                        {predictionResult.failure_probability}%
                      </p>
                    </div>
                  </div>

                  {/* Anomaly Badge */}
                  <div className="p-3 bg-navy-900 rounded-lg border border-navy-800 flex items-center justify-between">
                    <span className="text-xs text-slate-300">
                      Isolation Forest Anomaly Pattern:
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded ${
                        predictionResult.anomaly_detected
                          ? "bg-rose-500/20 text-rose-400"
                          : "bg-emerald-500/20 text-emerald-400"
                      }`}
                    >
                      {predictionResult.anomaly_status}
                    </span>
                  </div>

                  {/* Contributing Sensor Drivers */}
                  <div>
                    <h5 className="text-xs font-semibold text-slate-300 mb-2">
                      Key Contributing Sensor Observations
                    </h5>
                    <div className="space-y-2">
                      {predictionResult.contributing_factors.map((factor, i) => (
                        <div
                          key={i}
                          className="flex justify-between items-center p-2.5 bg-navy-950/60 rounded-md border border-navy-800 text-xs"
                        >
                          <span className="text-slate-300 font-medium">
                            {factor.parameter}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-slate-400">
                              {factor.value}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                                factor.impact === "Critical"
                                  ? "bg-rose-500/20 text-rose-400"
                                  : factor.impact === "High"
                                  ? "bg-amber-500/20 text-amber-400"
                                  : "bg-slate-700 text-slate-300"
                              }`}
                            >
                              {factor.impact}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Maintenance Recommendations */}
                  <div>
                    <h5 className="text-xs font-semibold text-slate-300 mb-2">
                      Actionable Engineering Instructions
                    </h5>
                    <ul className="space-y-1.5">
                      {predictionResult.recommendations.map((rec, i) => (
                        <li
                          key={i}
                          className="text-xs text-slate-300 flex items-start gap-2 bg-navy-900/40 p-2.5 rounded border border-navy-800"
                        >
                          <Wrench className="w-3.5 h-3.5 text-brand-blue shrink-0 mt-0.5" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="glass-panel p-10 rounded-xl border border-navy-700/80 flex flex-col items-center justify-center text-center h-full">
                  <Gauge className="w-12 h-12 text-slate-600 mb-4" />
                  <h4 className="text-base font-bold text-white">
                    Awaiting Machine Telemetry Input
                  </h4>
                  <p className="text-xs text-slate-400 max-w-sm mt-1">
                    Fill the sensor parameters on the console and click "Analyze
                    Machine Health" to trigger supervised and unsupervised ML
                    evaluation.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------------- TAB 4: ISOLATION FOREST ANOMALIES ---------------- */}
        {activeTab === "anomalies" && (
          <div className="space-y-6">
            <div className="glass-panel p-6 rounded-xl border border-navy-700">
              <h3 className="text-base font-bold text-white mb-2">
                Unsupervised Isolation Forest Operating Envelope
              </h3>
              <p className="text-xs text-slate-400 mb-6">
                Isolation Forest separates multi-dimensional outliers from nominal
                operating clusters without requiring labeled failure states.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-navy-900/60 rounded-xl border border-navy-800">
                  <span className="text-xs text-slate-400">Contamination Factor</span>
                  <p className="text-2xl font-bold text-brand-accent mt-1">7.0%</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Configured expected anomaly fraction
                  </p>
                </div>
                <div className="p-4 bg-navy-900/60 rounded-xl border border-navy-800">
                  <span className="text-xs text-slate-400">Trees in Ensemble</span>
                  <p className="text-2xl font-bold text-white mt-1">120 Estimators</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Trained on nominal subspace
                  </p>
                </div>
                <div className="p-4 bg-navy-900/60 rounded-xl border border-navy-800">
                  <span className="text-xs text-slate-400">Latency Per Cycle</span>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">~1.8 ms</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Optimal for edge deployment
                  </p>
                </div>
              </div>
            </div>

            {/* Scatter anomaly display mockup */}
            <div className="glass-panel p-6 rounded-xl border border-navy-700">
              <h4 className="text-sm font-semibold text-white mb-4">
                Vibration vs Torque Outlier Mapping
              </h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { range: "Normal Cluster (1-2.5 mm/s)", samples: 480 },
                      { range: "Sub-critical Drift (2.5-4.0 mm/s)", samples: 94 },
                      { range: "Severe Anomaly (>4.5 mm/s)", samples: 26 },
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#233256" />
                    <XAxis dataKey="range" stroke="#94A3B8" />
                    <YAxis stroke="#94A3B8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1C2541",
                        borderColor: "#3A506B",
                      }}
                    />
                    <Bar dataKey="samples" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 5: ALERTS & INCIDENTS ---------------- */}
        {activeTab === "alerts" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-base font-bold text-white">
                Active Industrial Incident Feed
              </h3>
              <span className="text-xs text-slate-400 font-mono">
                {alerts.filter((a) => a.status === "Active").length} Unresolved Alerts
              </span>
            </div>

            <div className="space-y-3">
              {alerts.map((al) => (
                <div
                  key={al.id}
                  className={`glass-panel p-5 rounded-xl border transition flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
                    al.severity === "Critical"
                      ? "border-rose-500/50"
                      : "border-amber-500/40"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-brand-accent">
                        {al.machine_id}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          al.severity === "Critical"
                            ? "bg-rose-500/20 text-rose-400"
                            : "bg-amber-500/20 text-amber-400"
                        }`}
                      >
                        {al.severity}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {al.timestamp}
                      </span>
                    </div>
                    <h5 className="text-sm font-semibold text-white">
                      {al.alert_type}
                    </h5>
                    <p className="text-xs text-slate-300">{al.description}</p>
                    <p className="text-xs text-brand-accent font-medium mt-1">
                      Action Required: {al.recommended_action}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {al.status === "Active" ? (
                      <button
                        onClick={() => resolveAlert(al.id)}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition shadow-md"
                      >
                        Mark as Resolved
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Resolved
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ---------------- TAB 6: REPORTS & AUDIT ---------------- */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            <div className="glass-panel p-6 rounded-xl border border-navy-700">
              <h3 className="text-base font-bold text-white mb-2">
                Predictive Maintenance Audit & Data Export
              </h3>
              <p className="text-xs text-slate-400 mb-6">
                Extract full sensor distributions, health index calculations, and
                maintenance recommendations for ISO plant compliance.
              </p>

              <button
                onClick={downloadReportCSV}
                className="flex items-center gap-2 px-5 py-2.5 bg-brand-blue hover:bg-sky-500 font-semibold text-white rounded-lg text-xs transition shadow-lg shadow-brand-blue/20"
              >
                <Download className="w-4 h-4" />
                Download Complete Fleet Telemetry Audit (CSV)
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

