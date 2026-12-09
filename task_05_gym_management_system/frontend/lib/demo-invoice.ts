import type { MembershipSubscription } from "@/types/membership";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(value: string | null) {
  if (!value) return "Not available";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function downloadDemoInvoice(subscription: MembershipSubscription) {
  const invoiceNumber = subscription.id.slice(0, 8).toUpperCase();
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(subscription.price_inr));
  const content = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Demo membership invoice ${invoiceNumber}</title>
  <style>
    body{font:16px/1.5 Arial,sans-serif;color:#1a1c17;margin:48px auto;max-width:760px;padding:0 24px}
    h1{font-size:28px;margin:0 0 8px}p{color:#596653}
    table{border-collapse:collapse;margin:32px 0;width:100%}
    th,td{border-bottom:1px solid #dfe6dc;padding:14px 8px;text-align:left}
    th:last-child,td:last-child{text-align:right}
    .note{background:#f3f6ef;border-radius:8px;padding:14px}
    @media print{body{margin:0 auto}.note{background:#f3f6ef!important;print-color-adjust:exact}}
  </style>
</head>
<body>
  <h1>Membership invoice</h1>
  <p>Demo receipt · Invoice ${invoiceNumber}</p>
  <table>
    <tbody>
      <tr><th>Member</th><td>${escapeHtml(subscription.member_name)}</td></tr>
      <tr><th>Plan</th><td>${escapeHtml(subscription.plan_name)}</td></tr>
      <tr><th>Confirmed on</th><td>${escapeHtml(formatDate(subscription.activated_at))}</td></tr>
      <tr><th>Valid until</th><td>${escapeHtml(formatDate(subscription.expires_at))}</td></tr>
      <tr><th>Duration</th><td>${subscription.duration_days} days</td></tr>
      <tr><th>Total</th><td>${escapeHtml(price)}</td></tr>
    </tbody>
  </table>
  <p class="note">Demo receipt only. Online payment processing is not enabled; this document is not a tax invoice or proof of an external payment.</p>
</body>
</html>`;
  const objectUrl = URL.createObjectURL(
    new Blob([content], { type: "text/html;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `membership-invoice-${invoiceNumber}.html`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
