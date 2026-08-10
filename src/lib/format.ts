export const money = (v: number | string | null | undefined) => {
  const n = typeof v === "string" ? parseFloat(v) : (v ?? 0);
  return (
    "৳" +
    (Number.isFinite(n) ? n : 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
};

export const shortDate = (d: string | Date) => {
  const dt = typeof d === "string" ? new Date(d) : d;
  return dt.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "2-digit" });
};

export const dateTime = (d: string | Date) => {
  const dt = typeof d === "string" ? new Date(d) : d;
  return dt.toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const CENTER = {
  name: "Kanti Diagnostic Centre",
  address: "Sheikh Bahadur Rahman Market, Hospital Gate, Thana Road, Lakshmipasha, Lohagara, Narail.",
  phone: "Mobile: 01728-263808, Telephone: 0381-999986",
  email: "kantidiagnosticcenter336@gmail.com",
  website: "",
};

/** Remove any leading "Dr." / "Dr" / "ডা." prefix from a doctor name. */
export const stripDr = (name: string) =>
  name.replace(/^\s*(dr\.?|ডাঃ|ডা\.?)\s*/i, "").trim();

/** Always store/display doctor names with a "Dr. " prefix. */
export const withDrPrefix = (name: string) => {
  const base = stripDr(name);
  return base ? `Dr. ${base}` : "";
};
