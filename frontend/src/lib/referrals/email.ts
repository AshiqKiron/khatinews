import "server-only";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function isReferralEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim());
}

export async function sendReferralInviteEmail(input: {
  recipientEmail: string;
  senderName: string;
  inviteUrl: string;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    return { sent: false };
  }

  const name = escapeHtml(input.senderName);
  const url = escapeHtml(input.inviteUrl);
  const subject = `${input.senderName} sent you 1 month of khatinews Pro`;
  const html = `
    <p>${name} shared 1 free month of <strong>khatinews Pro</strong> with you.</p>
    <p>${name} আপনাকে ১ মাসের khatinews Pro উপহার পাঠিয়েছেন।</p>
    <p><a href="${url}">Claim your free month</a></p>
    <p>If the button does not work, paste this link into your browser:<br />${url}</p>
  `;
  const text = [
    `${input.senderName} shared 1 free month of khatinews Pro with you.`,
    `${input.senderName} আপনাকে ১ মাসের khatinews Pro উপহার পাঠিয়েছেন।`,
    `Claim your free month: ${input.inviteUrl}`,
  ].join("\n\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.recipientEmail],
        subject,
        html,
        text,
      }),
    });
    if (!response.ok) {
      return { sent: false, error: `email_http_${response.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, error: "email_network_failed" };
  }
}
