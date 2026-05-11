import { useState, useEffect } from "react";

// ─── Units ─────────────────────────────────────────────────────────────────
const UNITS = {
  si: { force: "kN", pressure: "kN/m²", length: "m", label: "SI (metric)",    ref: "kN, m → kN/m²" },
  us: { force: "kip", pressure: "ksf",   length: "ft", label: "US customary", ref: "kip, ft → ksf"  },
};

const DEFAULTS = {
  si: { Q: 100, x: 2,   y: 1.5, z: 3  },
  us: { Q: 22,  x: 6,   y: 5,   z: 10 },
};

// ─── Boussinesq full stress tensor ────────────────────────────────────────
// Ref: Boussinesq (1885); Das, Principles of Geotechnical Engineering
// Q applied at surface origin; z positive downward
function calcStress(Q, x, y, z, nu) {
  const r2 = x * x + y * y;
  const r  = Math.sqrt(r2);
  const R  = Math.sqrt(r2 + z * z);
  const R3 = Math.pow(R, 3);
  const R5 = Math.pow(R, 5);
  const Rz = R + z;

  const sz  = (3 * Q * Math.pow(z, 3)) / (2 * Math.PI * R5);
  const IB  = sz / Q;
  const txz = (3 * Q * x * z * z) / (2 * Math.PI * R5);
  const tyz = (3 * Q * y * z * z) / (2 * Math.PI * R5);

  const c = Q / (2 * Math.PI);
  const sx = c * (
    (3 * x * x * z) / R5
    - nu * (z / R3 - 1 / (R * Rz) + (x * x * (2 * R + z)) / (R3 * Rz * Rz))
  );
  const sy = c * (
    (3 * y * y * z) / R5
    - nu * (z / R3 - 1 / (R * Rz) + (y * y * (2 * R + z)) / (R3 * Rz * Rz))
  );
  const txy = c * (
    (3 * x * y * z) / R5
    - nu * (x * y * (2 * R + z)) / (R3 * Rz * Rz)
  );

  return { sz, sx, sy, txz, tyz, txy, IB, r, R };
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function fmt(v, d) {
  const dec = d !== undefined ? d : 4;
  if (v === null || v === undefined || isNaN(v)) return "—";
  return Number(v).toFixed(dec);
}

// ─── Primitive components ──────────────────────────────────────────────────
function NumInput({ value, onChange, step, min, extraStyle }) {
  return (
    <input
      type="number"
      value={value}
      step={step}
      min={min}
      onChange={function(e) { onChange(parseFloat(e.target.value)); }}
      style={Object.assign({
        width: "100%", boxSizing: "border-box",
        padding: "6px 8px", fontSize: 13,
        borderRadius: 6, border: "0.5px solid rgba(0,0,0,0.2)",
        background: "#fff", color: "#111",
      }, extraStyle || {})}
    />
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <label style={{ display: "block", fontSize: 13, color: "#555", marginBottom: 3 }}>{label}</label>
      {children}
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: "rgba(0,0,0,0.08)", margin: "0.875rem 0" }} />;
}

function SectionDivider({ children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "1rem 0 0.5rem" }}>
      <span style={{
        fontSize: 11, fontWeight: 500, color: "#999",
        textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap",
      }}>
        {children}
      </span>
      <div style={{ flex: 1, height: 1, background: "rgba(0,0,0,0.08)" }} />
    </div>
  );
}

function Metric({ label, value, unit, accent, warn }) {
  const bg    = accent ? "#e6f1fb" : warn ? "#faeeda" : "#f5f5f3";
  const color = accent ? "#185FA5" : warn ? "#854F0B" : "#111";
  const muted = accent ? "#185FA5" : warn ? "#854F0B" : "#888";
  return (
    <div style={{ background: bg, borderRadius: 8, padding: "0.75rem 1rem", textAlign: "center" }}>
      <p style={{ fontSize: 11, fontWeight: 500, color: muted, textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 3px" }}>{label}</p>
      <p style={{ fontSize: 17, fontWeight: 500, color: color, margin: 0 }}>{value}</p>
      {unit && <span style={{ fontSize: 10, color: muted }}>{unit}</span>}
    </div>
  );
}

// ─── Tensor cell — proper named component, no inline function ──────────────
function TensorCell({ symbol, value, isDiag }) {
  return (
    <div style={{
      background: isDiag ? "#fff" : "#f9f9f7",
      border: isDiag ? "0.5px solid rgba(0,0,0,0.18)" : "0.5px dashed rgba(0,0,0,0.15)",
      borderRadius: 6, padding: "7px 6px", textAlign: "center",
    }}>
      <p style={{ fontFamily: "monospace", fontSize: 10, color: "#888", margin: "0 0 2px" }}>{symbol}</p>
      <p style={{ fontSize: 13, fontWeight: 500, color: "#111", margin: 0 }}>{value}</p>
    </div>
  );
}

function TensorMatrix({ res }) {
  var sx  = res ? fmt(res.sx,  3) : "—";
  var sy  = res ? fmt(res.sy,  3) : "—";
  var sz  = res ? fmt(res.sz,  3) : "—";
  var txy = res ? fmt(res.txy, 3) : "—";
  var txz = res ? fmt(res.txz, 3) : "—";
  var tyz = res ? fmt(res.tyz, 3) : "—";

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 5 }}>
      <TensorCell symbol="σ_x"  value={sx}  isDiag={true}  />
      <TensorCell symbol="τ_xy" value={txy} isDiag={false} />
      <TensorCell symbol="τ_xz" value={txz} isDiag={false} />
      <TensorCell symbol="τ_yx" value={txy} isDiag={false} />
      <TensorCell symbol="σ_y"  value={sy}  isDiag={true}  />
      <TensorCell symbol="τ_yz" value={tyz} isDiag={false} />
      <TensorCell symbol="τ_zx" value={txz} isDiag={false} />
      <TensorCell symbol="τ_zy" value={tyz} isDiag={false} />
      <TensorCell symbol="σ_z"  value={sz}  isDiag={true}  />
    </div>
  );
}

// ─── Geometry box ──────────────────────────────────────────────────────────
function GeomBox({ res, z, lu }) {
  var boxStyle = {
    background: "#f5f5f3", borderRadius: 8,
    padding: "10px 14px", fontFamily: "monospace",
    fontSize: 11, color: "#555", lineHeight: 1.9,
    whiteSpace: "pre-wrap", margin: 0,
  };

  var header = [
    "Point load Q applied at origin (0,0,0)",
    "z positive downward into half-space",
    "",
    "r   = sqrt(x² + y²)       horizontal distance",
    "R   = sqrt(r² + z²)       3D distance from load",
    "",
    "────────────────────────────────",
    "Computed intermediates:",
    "",
  ].join("\n");

  if (!res) {
    return (
      <div style={boxStyle}>
        {header + "r   = —\nR   = —\nr/z = —\nz/R = —"}
      </div>
    );
  }

  var rz  = z !== 0 ? fmt(res.r / z, 4) : "∞";
  var zR  = fmt(z / res.R, 4);
  var body = "r   = " + fmt(res.r, 4) + " " + lu + "\nR   = " + fmt(res.R, 4) + " " + lu + "\nr/z = " + rz + "\nz/R = " + zR;

  return <div style={boxStyle}>{header + body}</div>;
}

// ─── Formula box ───────────────────────────────────────────────────────────
function FormulaBox({ res, Q, x, y, z, nu, pu }) {
  var boxStyle = {
    background: "#f5f5f3", borderRadius: 8,
    padding: "10px 14px", fontFamily: "monospace",
    fontSize: 11, color: "#555", lineHeight: 1.9,
    whiteSpace: "pre-wrap",
  };

  if (!res) return <div style={boxStyle}>Enter values and calculate</div>;

  var lines = [
    "σ_z  = 3Q·z³ / (2π·R⁵)",
    "     = 3×" + Q + "×" + fmt(z,2) + "³ / (2π×" + fmt(res.R,4) + "⁵)",
    "     = " + fmt(res.sz,4) + " " + pu,
    "",
    "σ_x  = Q/(2π)·[3x²z/R⁵ − ν·(z/R³ − 1/(R(R+z)) + x²(2R+z)/(R³(R+z)²))]",
    "     = " + fmt(res.sx,4) + " " + pu,
    "",
    "σ_y  = Q/(2π)·[3y²z/R⁵ − ν·(z/R³ − 1/(R(R+z)) + y²(2R+z)/(R³(R+z)²))]",
    "     = " + fmt(res.sy,4) + " " + pu,
    "",
    "τ_xz = 3Q·x·z² / (2π·R⁵)",
    "     = 3×" + Q + "×" + fmt(x,2) + "×" + fmt(z,2) + "² / (2π×" + fmt(res.R,4) + "⁵)",
    "     = " + fmt(res.txz,4) + " " + pu,
    "",
    "τ_yz = 3Q·y·z² / (2π·R⁵)",
    "     = 3×" + Q + "×" + fmt(y,2) + "×" + fmt(z,2) + "² / (2π×" + fmt(res.R,4) + "⁵)",
    "     = " + fmt(res.tyz,4) + " " + pu,
    "",
    "τ_xy = Q/(2π)·[3xyz/R⁵ − ν·xy(2R+z)/(R³(R+z)²)]",
    "     = " + fmt(res.txy,4) + " " + pu,
    "",
    "I_B  = σ_z / Q = " + fmt(res.IB,6) + "   [ν = " + nu + "]",
  ].join("\n");

  return <div style={boxStyle}>{lines}</div>;
}

// ─── Main export ───────────────────────────────────────────────────────────
export default function BoussinesqPointFullStress() {
  var [units, setUnits] = useState("si");
  var [Q,  setQ]  = useState(DEFAULTS.si.Q);
  var [x,  setX]  = useState(DEFAULTS.si.x);
  var [y,  setY]  = useState(DEFAULTS.si.y);
  var [z,  setZ]  = useState(DEFAULTS.si.z);
  var [nu, setNu] = useState(0.3);
  var [res, setRes] = useState(null);

  var u = UNITS[units];

  useEffect(function() {
    var d = DEFAULTS[units];
    setQ(d.Q); setX(d.x); setY(d.y); setZ(d.z);
    setRes(null);
  }, [units]);

  function calculate() {
    if (!Q || !z || isNaN(x) || isNaN(y) || isNaN(nu)) return;
    setRes(calcStress(Q, x, y, z, nu));
  }

  var cardStyle = {
    background: "#fff",
    border: "0.5px solid rgba(0,0,0,0.12)",
    borderRadius: 12,
    padding: "1rem 1.25rem",
  };

  var secLabel = {
    fontSize: 11, fontWeight: 500, color: "#888",
    textTransform: "uppercase", letterSpacing: "0.06em",
    margin: "0 0 8px",
  };

  return (
    <div style={{ maxWidth: 920, margin: "0 auto", padding: "1.5rem 1rem", fontFamily: "Georgia, serif", color: "#111" }}>

      <h2 style={{ fontSize: 20, fontWeight: 500, margin: "0 0 0.2rem" }}>
        Boussinesq point load — full stress tensor
      </h2>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 1.25rem" }}>
        All six stress components at point (x, y, z) below a surface point load Q
      </p>

      {/* Unit toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, background: "#f5f5f3", border: "0.5px solid rgba(0,0,0,0.1)", borderRadius: 8, padding: "10px 16px", marginBottom: "1rem" }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: "#666" }}>Unit system:</span>
        {["si", "us"].map(function(key) {
          return (
            <label key={key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer", color: units === key ? "#185FA5" : "#111", fontWeight: units === key ? 500 : 400 }}>
              <input type="radio" name="bpf-units" checked={units === key} onChange={function() { setUnits(key); }} style={{ accentColor: "#185FA5" }} />
              {UNITS[key].label}
            </label>
          );
        })}
        <span style={{ fontSize: 11, color: "#aaa", marginLeft: "auto" }}>{u.ref}</span>
      </div>

      {/* Two-column: inputs | geometry + tensor */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>

        {/* Inputs */}
        <div style={cardStyle}>
          <p style={secLabel}>Point load parameters</p>

          <Field label={"Point load Q (" + u.force + ")"}>
            <NumInput value={Q} onChange={setQ} step={10} />
          </Field>
          <Field label={"x — along x-axis (" + u.length + ")"}>
            <NumInput value={x} onChange={setX} step={0.5} min={0} />
          </Field>
          <Field label={"y — along y-axis (" + u.length + ")"}>
            <NumInput value={y} onChange={setY} step={0.5} min={0} />
          </Field>
          <Field label={"z — depth below surface (" + u.length + ")"}>
            <NumInput value={z} onChange={setZ} step={0.5} min={0.01} />
          </Field>

          <Divider />
          <p style={secLabel}>Poisson's ratio ν</p>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 13, color: "#666", whiteSpace: "nowrap" }}>ν =</span>
            <NumInput value={nu} onChange={setNu} step={0.05} min={0} extraStyle={{ width: 80 }} />
            <span style={{ fontSize: 12, color: "#aaa" }}>Required for σ_x, σ_y, τ_xy</span>
          </div>
          <p style={{ fontSize: 11, color: "#aaa", margin: "0 0 12px", lineHeight: 1.5 }}>
            σ_z, τ_xz, τ_yz are ν-independent.
          </p>

          <Divider />
          <button
            onClick={calculate}
            style={{ width: "100%", padding: "9px 12px", fontSize: 13, borderRadius: 6, border: "0.5px solid rgba(0,0,0,0.2)", background: "transparent", cursor: "pointer" }}
          >
            Calculate full stress tensor ↗
          </button>
        </div>

        {/* Geometry + tensor */}
        <div style={cardStyle}>
          <p style={secLabel}>Coordinate geometry</p>
          <GeomBox res={res} z={z} lu={u.length} />

          <Divider />
          <p style={secLabel}>{"Stress tensor [σ] (" + u.pressure + ")"}</p>
          <div style={{ display: "flex", gap: 14, marginBottom: 8 }}>
            <span style={{ fontSize: 11, color: "#888" }}>■ Normal (diagonal)</span>
            <span style={{ fontSize: 11, color: "#888" }}>╌ Shear (off-diagonal)</span>
          </div>
          <TensorMatrix res={res} />
          <p style={{ fontSize: 11, color: "#aaa", marginTop: 6, lineHeight: 1.5 }}>
            Symmetric: τ_xy = τ_yx, τ_xz = τ_zx, τ_yz = τ_zy
          </p>
        </div>
      </div>

      {/* Results */}
      {res && (
        <div>
          <SectionDivider>Normal stresses</SectionDivider>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
            <Metric label="Δσ_z (vertical)"     value={fmt(res.sz)} unit={u.pressure} accent={true} />
            <Metric label="Δσ_x (horizontal x)" value={fmt(res.sx)} unit={u.pressure} />
            <Metric label="Δσ_y (horizontal y)" value={fmt(res.sy)} unit={u.pressure} />
          </div>

          <SectionDivider>Shear stresses</SectionDivider>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
            <Metric label="τ_xz (x-face, z-dir)" value={fmt(res.txz)} unit={u.pressure} warn={true} />
            <Metric label="τ_yz (y-face, z-dir)" value={fmt(res.tyz)} unit={u.pressure} warn={true} />
            <Metric label="τ_xy (x-face, y-dir)" value={fmt(res.txy)} unit={u.pressure} warn={true} />
          </div>

          <SectionDivider>Derived quantities</SectionDivider>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
            <Metric label="I_B (Boussinesq)"  value={fmt(res.IB, 6)} />
            <Metric label={"r (" + u.length + ")"} value={fmt(res.r, 4)} />
            <Metric label={"R (" + u.length + ")"} value={fmt(res.R, 4)} />
            <Metric label="r / z"             value={z !== 0 ? fmt(res.r / z, 4) : "∞"} />
          </div>

          <SectionDivider>Equations evaluated</SectionDivider>
          <FormulaBox res={res} Q={Q} x={x} y={y} z={z} nu={nu} pu={u.pressure} />
        </div>
      )}

      <Divider />
      <p style={{ fontSize: 11, color: "#aaa", lineHeight: 1.6 }}>
        Boussinesq (1885), as presented in Das, Principles of Geotechnical Engineering.
        Elastic, isotropic, homogeneous, semi-infinite half-space. Results are stress increases Δσ above geostatic.
        Load Q at surface origin; x, y, z define the point of interest with z positive downward.
      </p>

    </div>
  );
}
