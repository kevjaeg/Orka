/**
 * English AGB (Terms of Service) content -- courtesy translation.
 *
 * IMPORTANT: This is a structured placeholder. Must be reviewed
 * by a qualified attorney before production use.
 *
 * @module
 */

export function TermsContentEn() {
  return (
    <>
      <h1>Terms of Service</h1>

      <h2>1. Scope</h2>
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) apply to the use of the
        Orka platform (&ldquo;Service&rdquo;), provided by [Company Name GmbH],
        [Address] (&ldquo;Provider&rdquo;).
      </p>
      <p>
        By registering for and using the Service, the user accepts these Terms.
      </p>

      <h2>2. Service Description</h2>
      <p>
        Orka is a SaaS platform for creating and managing AI-powered chatbots.
        The Service includes:
      </p>
      <ul>
        <li>Creation and configuration of chatbots</li>
        <li>Knowledge base ingestion (URLs, PDFs, FAQs)</li>
        <li>AI-powered chatbot responses via Mistral AI</li>
        <li>Analytics and conversation management</li>
        <li>Embeddable chat widget for external websites</li>
      </ul>

      <h2>3. Contract Formation and Registration</h2>
      <p>
        The contract is formed upon registration of a user account. The user
        is obliged to provide truthful information and to keep their access
        credentials confidential.
      </p>

      <h2>4. Plans and Pricing</h2>
      <p>
        The Service is offered in the following plans:
      </p>
      <ul>
        <li>
          <strong>Free</strong>: 100 messages/month, 1 bot, free of charge
        </li>
        <li>
          <strong>Pro</strong>: 5,000 messages/month, 5 bots, &euro;49/month
        </li>
        <li>
          <strong>Business</strong>: 25,000 messages/month, unlimited bots,
          &euro;149/month
        </li>
      </ul>
      <p>
        All prices are exclusive of applicable VAT where required. The Provider
        reserves the right to change prices with 30 days advance notice.
      </p>

      <h2>5. Payment Terms</h2>
      <p>
        Payment processing is handled by Stripe. By subscribing to a paid plan,
        the user authorizes SEPA direct debit or credit card payment. Invoices
        are issued monthly in advance.
      </p>

      <h2>6. Cancellation</h2>
      <p>
        Paid plans can be cancelled at any time, effective at the end of the
        current billing period. Cancellation is done through the Stripe
        Customer Portal or by email to kontakt@orka.app.
      </p>
      <p>
        After cancellation, the account is downgraded to the Free plan. Data
        is deleted according to the retention policies.
      </p>

      <h2>7. Availability (SLA)</h2>
      <p>
        The Provider aims for 99.9% availability per calendar month (Business
        plan). Scheduled maintenance is excluded from SLA calculations and
        will be announced at least 48 hours in advance.
      </p>

      <h2>8. Data Protection and GDPR</h2>
      <p>
        The Provider processes personal data in accordance with the Privacy
        Policy. Users who embed the chatbot on their websites are data
        controllers under the GDPR for their end users&apos; data. A Data
        Processing Agreement (DPA) is concluded between the Provider and the
        user.
      </p>

      <h2>9. User Obligations</h2>
      <p>The user agrees to:</p>
      <ul>
        <li>Not use the Service for unlawful purposes</li>
        <li>
          Not upload content that violates applicable law
        </li>
        <li>
          Inform their end users about the use of AI (AI labeling obligation)
        </li>
        <li>
          Provide a privacy policy that transparently discloses the use of Orka
        </li>
      </ul>

      <h2>10. Liability</h2>
      <p>
        The Provider&apos;s liability is limited to intent and gross negligence.
        No warranty is given for the accuracy of AI-generated responses. The
        user is responsible for reviewing chatbot responses.
      </p>

      <h2>11. Intellectual Property</h2>
      <p>
        Content uploaded by the user remains the user&apos;s property. The
        Provider receives a simple right of use for the purpose of providing
        the Service.
      </p>

      <h2>12. Changes to Terms</h2>
      <p>
        The Provider reserves the right to modify these Terms with reasonable
        notice (at least 30 days). Continued use after the notice period
        constitutes acceptance.
      </p>

      <h2>13. Final Provisions</h2>
      <p>
        The laws of the Federal Republic of Germany apply. The place of
        jurisdiction is [City], provided the user is a merchant, legal entity
        under public law, or a special fund under public law.
      </p>
      <p>
        If individual provisions of these Terms are invalid, the validity of
        the remaining provisions remains unaffected.
      </p>
    </>
  );
}
