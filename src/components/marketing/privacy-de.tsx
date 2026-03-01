/**
 * German privacy policy content.
 *
 * IMPORTANT: This is a structured placeholder. Must be reviewed
 * by a qualified attorney before production use.
 *
 * @module
 */

export function PrivacyContentDe() {
  return (
    <>
      <h1>Datenschutzerkl&auml;rung</h1>

      <h2>1. Verantwortlicher</h2>
      <p>
        <strong>[Firmenname GmbH]</strong><br />
        [Stra&szlig;e und Hausnummer]<br />
        [PLZ Ort]<br />
        Deutschland<br />
        E-Mail: datenschutz@orka.app
      </p>

      <h2>2. &Uuml;bersicht der Verarbeitungen</h2>
      <p>
        Diese Datenschutzerkl&auml;rung informiert Sie &uuml;ber die Verarbeitung
        personenbezogener Daten im Rahmen der Nutzung der Orka-Plattform
        gem&auml;&szlig; Art. 13, 14 DSGVO.
      </p>

      <h2>3. Rechtsgrundlagen</h2>
      <p>
        Die Verarbeitung personenbezogener Daten erfolgt auf folgenden
        Rechtsgrundlagen:
      </p>
      <ul>
        <li>
          <strong>Art. 6 Abs. 1 lit. a DSGVO</strong> &ndash; Einwilligung
        </li>
        <li>
          <strong>Art. 6 Abs. 1 lit. b DSGVO</strong> &ndash; Vertragserf&uuml;llung
        </li>
        <li>
          <strong>Art. 6 Abs. 1 lit. f DSGVO</strong> &ndash; Berechtigtes Interesse
        </li>
      </ul>

      <h2>4. Erhobene Daten</h2>
      <h3>4.1 Account-Daten</h3>
      <p>
        Bei der Registrierung erfassen wir: E-Mail-Adresse, Name (optional),
        Passwort (verschl&uuml;sselt gespeichert).
      </p>

      <h3>4.2 Nutzungsdaten</h3>
      <p>
        Chatbot-Konversationen, hochgeladene Wissensbasis-Dokumente,
        Bot-Konfigurationen.
      </p>

      <h3>4.3 Technische Daten</h3>
      <p>
        IP-Adresse (anonymisiert), Browser-Typ, Zugriffszeiten.
      </p>

      <h2>5. Auftragsverarbeiter und Unterauftragnehmer</h2>
      <p>
        Wir setzen folgende Dienstleister als Auftragsverarbeiter ein:
      </p>

      <table>
        <thead>
          <tr>
            <th>Dienst</th>
            <th>Anbieter</th>
            <th>Zweck</th>
            <th>Standort</th>
            <th>Rechtsgrundlage</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Mistral AI</td>
            <td>Mistral AI SAS, Frankreich</td>
            <td>KI-Sprachmodell f&uuml;r Chatbot-Antworten und Embeddings</td>
            <td>EU (Frankreich)</td>
            <td>Art. 6 Abs. 1 lit. b DSGVO</td>
          </tr>
          <tr>
            <td>Neon</td>
            <td>Neon Inc.</td>
            <td>PostgreSQL-Datenbank (eu-central-1, Frankfurt)</td>
            <td>EU (Frankfurt)</td>
            <td>Art. 6 Abs. 1 lit. b DSGVO</td>
          </tr>
          <tr>
            <td>Cloudflare R2</td>
            <td>Cloudflare Inc.</td>
            <td>Dateispeicherung (PDF-Uploads)</td>
            <td>EU</td>
            <td>Art. 6 Abs. 1 lit. b DSGVO</td>
          </tr>
          <tr>
            <td>Stripe</td>
            <td>Stripe Inc.</td>
            <td>Zahlungsabwicklung</td>
            <td>EU / USA (SCCs)</td>
            <td>Art. 6 Abs. 1 lit. b DSGVO</td>
          </tr>
          <tr>
            <td>Trigger.dev</td>
            <td>Trigger.dev Ltd.</td>
            <td>Hintergrund-Jobs (Crawling, Datenverarbeitung)</td>
            <td>EU</td>
            <td>Art. 6 Abs. 1 lit. b DSGVO</td>
          </tr>
          <tr>
            <td>Resend</td>
            <td>Resend Inc.</td>
            <td>Transaktions-E-Mails (Zahlungsbenachrichtigungen)</td>
            <td>USA (SCCs)</td>
            <td>Art. 6 Abs. 1 lit. b DSGVO</td>
          </tr>
          <tr>
            <td>Plausible Analytics</td>
            <td>Plausible Insights O&Uuml;, Estland</td>
            <td>Website-Analyse (cookie-frei, DSGVO-konform)</td>
            <td>EU</td>
            <td>Art. 6 Abs. 1 lit. f DSGVO</td>
          </tr>
          <tr>
            <td>Upstash</td>
            <td>Upstash Inc.</td>
            <td>Rate Limiting (Redis)</td>
            <td>EU (Frankfurt)</td>
            <td>Art. 6 Abs. 1 lit. f DSGVO</td>
          </tr>
          <tr>
            <td>Hetzner</td>
            <td>Hetzner Online GmbH, Deutschland</td>
            <td>Hosting der Anwendung</td>
            <td>EU (Deutschland)</td>
            <td>Art. 6 Abs. 1 lit. b DSGVO</td>
          </tr>
        </tbody>
      </table>

      <h2>6. Daten&uuml;bermittlung in Drittl&auml;nder</h2>
      <p>
        Soweit eine Daten&uuml;bermittlung an Dienstleister au&szlig;erhalb des
        EWR erfolgt (Stripe, Resend), geschieht dies auf Grundlage von
        EU-Standardvertragsklauseln (SCCs) gem&auml;&szlig; Art. 46 Abs. 2 lit.
        c DSGVO.
      </p>

      <h2>7. Speicherdauer</h2>
      <p>
        Personenbezogene Daten werden gel&ouml;scht, sobald der Zweck der
        Verarbeitung entf&auml;llt. Account-Daten werden bei Kontol&ouml;schung
        vollst&auml;ndig entfernt. Chatbot-Konversationen werden gem&auml;&szlig;
        der eingestellten Aufbewahrungsfrist automatisch gel&ouml;scht (Standard:
        90 Tage).
      </p>

      <h2>8. Betroffenenrechte</h2>
      <p>Sie haben folgende Rechte:</p>
      <ul>
        <li><strong>Auskunft</strong> (Art. 15 DSGVO)</li>
        <li><strong>Berichtigung</strong> (Art. 16 DSGVO)</li>
        <li><strong>L&ouml;schung</strong> (Art. 17 DSGVO)</li>
        <li><strong>Einschr&auml;nkung</strong> (Art. 18 DSGVO)</li>
        <li><strong>Daten&uuml;bertragbarkeit</strong> (Art. 20 DSGVO)</li>
        <li><strong>Widerspruch</strong> (Art. 21 DSGVO)</li>
      </ul>
      <p>
        Sie k&ouml;nnen diese Rechte in den Dashboard-Einstellungen unter
        &bdquo;Datenschutz&rdquo; aus&uuml;ben (Datenexport und
        Kontol&ouml;schung) oder sich per E-Mail an datenschutz@orka.app wenden.
      </p>

      <h2>9. Cookies</h2>
      <p>
        Orka verwendet ausschlie&szlig;lich technisch notwendige Cookies
        (Session-Cookies f&uuml;r die Authentifizierung). Analyse-Cookies
        (Plausible) werden nur mit Ihrer Einwilligung gesetzt.
      </p>

      <h2>10. Beschwerderecht</h2>
      <p>
        Sie haben das Recht, sich bei einer Datenschutz-Aufsichtsbeh&ouml;rde
        zu beschweren. Die f&uuml;r uns zust&auml;ndige Aufsichtsbeh&ouml;rde
        ist: [Landesdatenschutzbeh&ouml;rde einsetzen].
      </p>

      <h2>11. &Auml;nderungen dieser Datenschutzerkl&auml;rung</h2>
      <p>
        Wir behalten uns vor, diese Datenschutzerkl&auml;rung bei Bedarf
        anzupassen. Die aktuelle Version ist stets auf dieser Seite
        verf&uuml;gbar.
      </p>
    </>
  );
}
