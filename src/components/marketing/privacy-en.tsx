/**
 * English privacy policy content (courtesy translation).
 *
 * IMPORTANT: This is a structured placeholder. Must be reviewed
 * by a qualified attorney before production use.
 *
 * @module
 */

export function PrivacyContentEn() {
  return (
    <>
      <h1>Privacy Policy</h1>

      <h2>1. Data Controller</h2>
      <p>
        <strong>[Company Name GmbH]</strong><br />
        [Street and Number]<br />
        [Postal Code City]<br />
        Germany<br />
        Email: datenschutz@orka.app
      </p>

      <h2>2. Overview of Data Processing</h2>
      <p>
        This privacy policy informs you about the processing of personal data
        when using the Orka platform in accordance with Art. 13, 14 GDPR.
      </p>

      <h2>3. Legal Basis</h2>
      <p>
        The processing of personal data is based on the following legal grounds:
      </p>
      <ul>
        <li>
          <strong>Art. 6(1)(a) GDPR</strong> &ndash; Consent
        </li>
        <li>
          <strong>Art. 6(1)(b) GDPR</strong> &ndash; Performance of a contract
        </li>
        <li>
          <strong>Art. 6(1)(f) GDPR</strong> &ndash; Legitimate interest
        </li>
      </ul>

      <h2>4. Data Collected</h2>
      <h3>4.1 Account Data</h3>
      <p>
        During registration we collect: email address, name (optional),
        password (stored encrypted).
      </p>

      <h3>4.2 Usage Data</h3>
      <p>
        Chatbot conversations, uploaded knowledge base documents,
        bot configurations.
      </p>

      <h3>4.3 Technical Data</h3>
      <p>
        IP address (anonymized), browser type, access times.
      </p>

      <h2>5. Sub-processors</h2>
      <p>
        We use the following service providers as sub-processors:
      </p>

      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Provider</th>
            <th>Purpose</th>
            <th>Location</th>
            <th>Legal Basis</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Mistral AI</td>
            <td>Mistral AI SAS, France</td>
            <td>AI language model for chatbot responses and embeddings</td>
            <td>EU (France)</td>
            <td>Art. 6(1)(b) GDPR</td>
          </tr>
          <tr>
            <td>Neon</td>
            <td>Neon Inc.</td>
            <td>PostgreSQL database (eu-central-1, Frankfurt)</td>
            <td>EU (Frankfurt)</td>
            <td>Art. 6(1)(b) GDPR</td>
          </tr>
          <tr>
            <td>Cloudflare R2</td>
            <td>Cloudflare Inc.</td>
            <td>File storage (PDF uploads)</td>
            <td>EU</td>
            <td>Art. 6(1)(b) GDPR</td>
          </tr>
          <tr>
            <td>Stripe</td>
            <td>Stripe Inc.</td>
            <td>Payment processing</td>
            <td>EU / USA (SCCs)</td>
            <td>Art. 6(1)(b) GDPR</td>
          </tr>
          <tr>
            <td>Trigger.dev</td>
            <td>Trigger.dev Ltd.</td>
            <td>Background jobs (crawling, data processing)</td>
            <td>EU</td>
            <td>Art. 6(1)(b) GDPR</td>
          </tr>
          <tr>
            <td>Resend</td>
            <td>Resend Inc.</td>
            <td>Transactional emails (payment notifications)</td>
            <td>USA (SCCs)</td>
            <td>Art. 6(1)(b) GDPR</td>
          </tr>
          <tr>
            <td>Plausible Analytics</td>
            <td>Plausible Insights O&Uuml;, Estonia</td>
            <td>Website analytics (cookie-free, GDPR-compliant)</td>
            <td>EU</td>
            <td>Art. 6(1)(f) GDPR</td>
          </tr>
          <tr>
            <td>Upstash</td>
            <td>Upstash Inc.</td>
            <td>Rate limiting (Redis)</td>
            <td>EU (Frankfurt)</td>
            <td>Art. 6(1)(f) GDPR</td>
          </tr>
          <tr>
            <td>Hetzner</td>
            <td>Hetzner Online GmbH, Germany</td>
            <td>Application hosting</td>
            <td>EU (Germany)</td>
            <td>Art. 6(1)(b) GDPR</td>
          </tr>
        </tbody>
      </table>

      <h2>6. Data Transfers to Third Countries</h2>
      <p>
        Where data is transferred to service providers outside the EEA
        (Stripe, Resend), this is done on the basis of EU Standard Contractual
        Clauses (SCCs) pursuant to Art. 46(2)(c) GDPR.
      </p>

      <h2>7. Data Retention</h2>
      <p>
        Personal data is deleted as soon as the purpose of processing ceases.
        Account data is completely removed upon account deletion. Chatbot
        conversations are automatically deleted according to the configured
        retention period (default: 90 days).
      </p>

      <h2>8. Data Subject Rights</h2>
      <p>You have the following rights:</p>
      <ul>
        <li><strong>Right of access</strong> (Art. 15 GDPR)</li>
        <li><strong>Right to rectification</strong> (Art. 16 GDPR)</li>
        <li><strong>Right to erasure</strong> (Art. 17 GDPR)</li>
        <li><strong>Right to restriction</strong> (Art. 18 GDPR)</li>
        <li><strong>Right to data portability</strong> (Art. 20 GDPR)</li>
        <li><strong>Right to object</strong> (Art. 21 GDPR)</li>
      </ul>
      <p>
        You can exercise these rights in the dashboard settings under
        &ldquo;Privacy&rdquo; (data export and account deletion) or contact us
        at datenschutz@orka.app.
      </p>

      <h2>9. Cookies</h2>
      <p>
        Orka uses only technically necessary cookies (session cookies for
        authentication). Analytics cookies (Plausible) are only set with your
        consent.
      </p>

      <h2>10. Right to Lodge a Complaint</h2>
      <p>
        You have the right to lodge a complaint with a data protection
        supervisory authority. The supervisory authority responsible for us is:
        [Insert state data protection authority].
      </p>

      <h2>11. Changes to This Privacy Policy</h2>
      <p>
        We reserve the right to update this privacy policy as needed. The
        current version is always available on this page.
      </p>
    </>
  );
}
