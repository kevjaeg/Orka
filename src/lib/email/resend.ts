/**
 * Resend email client and transactional email helpers.
 *
 * Used for payment-related notifications (e.g., failed invoices).
 *
 * @module
 */

import { Resend } from "resend";

function createResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error(
      "RESEND_API_KEY environment variable is not set. " +
        "Please add it to your .env.local file."
    );
  }
  return new Resend(apiKey);
}

/** Lazy-initialized Resend client singleton. */
let _resend: Resend | null = null;

function getResend(): Resend {
  if (!_resend) {
    _resend = createResendClient();
  }
  return _resend;
}

/**
 * Send a payment-failed notification email to the user.
 *
 * @param email - The recipient email address.
 * @param customerName - The customer's display name (optional).
 */
export async function sendPaymentFailedEmail(
  email: string,
  customerName?: string
): Promise<void> {
  const resend = getResend();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://orka.app";
  const billingUrl = `${appUrl}/dashboard/billing`;
  const greeting = customerName ? `Hallo ${customerName}` : "Hallo";

  await resend.emails.send({
    from: "Orka <noreply@orka.app>",
    to: email,
    subject: "Zahlung fehlgeschlagen - Bitte Zahlungsmethode aktualisieren",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a1a;">${greeting},</h2>
        <p>leider konnte Ihre letzte Zahlung f&uuml;r Ihr Orka-Abonnement nicht verarbeitet werden.</p>
        <p>
          Bitte aktualisieren Sie Ihre Zahlungsmethode in Ihren
          <a href="${billingUrl}" style="color: #2563eb;">Abrechnungseinstellungen</a>,
          um eine Unterbrechung Ihres Dienstes zu vermeiden.
        </p>
        <p style="margin-top: 24px;">
          <a href="${billingUrl}"
             style="display: inline-block; background: #2563eb; color: #fff; padding: 12px 24px; border-radius: 6px; text-decoration: none;">
            Zahlungsmethode aktualisieren
          </a>
        </p>
        <p style="margin-top: 32px; color: #666; font-size: 14px;">
          Falls Sie Fragen haben, antworten Sie einfach auf diese E-Mail.<br/>
          &mdash; Das Orka-Team
        </p>
      </div>
    `,
  });
}
