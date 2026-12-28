export type BadgeStatus = {
  label: string;
  message: string;
  color: string;
};

export function badgeStatus(input: {
  critical: boolean;
  loadFlag: "high" | "low";
  urgency: number;
}): BadgeStatus {
  if (input.critical) {
    return { label: "OSSX", message: "critical", color: "#b91c1c" };
  }
  if (input.loadFlag === "high") {
    return { label: "OSSX", message: "load", color: "#b45309" };
  }
  const urgency = Math.max(0, Math.min(100, Math.round(input.urgency)));
  if (urgency >= 60) {
    return {
      label: "OSSX",
      message: `urgency ${urgency}`,
      color: "#b45309",
    };
  }
  if (urgency >= 30) {
    return {
      label: "OSSX",
      message: `urgency ${urgency}`,
      color: "#0f766e",
    };
  }
  return { label: "OSSX", message: "quiet", color: "#0f766e" };
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function textWidth(text: string): number {
  return Math.ceil(text.length * 6.2) + 10;
}

export function renderBadgeSvg(status: BadgeStatus): string {
  const label = escapeXml(status.label);
  const message = escapeXml(status.message);
  const left = textWidth(status.label);
  const right = textWidth(status.message);
  const width = left + right;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" role="img" aria-label="${label}: ${message}">
  <title>${label}: ${message}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#fff" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r"><rect width="${width}" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${left}" height="20" fill="#555"/>
    <rect x="${left}" width="${right}" height="20" fill="${status.color}"/>
    <rect width="${width}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">
    <text x="${left / 2}" y="14">${label}</text>
    <text x="${left + right / 2}" y="14">${message}</text>
  </g>
</svg>`;
}
