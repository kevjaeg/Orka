/**
 * English Impressum (Legal Notice) content -- courtesy translation.
 *
 * IMPORTANT: Replace all placeholder values with real company information
 * before going to production.
 *
 * @module
 */

export function ImprintContentEn() {
  return (
    <>
      <h1>Legal Notice</h1>

      <h2>Information pursuant to &sect;5 TMG</h2>
      <p>
        <strong>[Company Name GmbH]</strong><br />
        [Street and Number]<br />
        [Postal Code City]<br />
        Germany
      </p>

      <h2>Represented by</h2>
      <p>
        Managing Director: [First and Last Name]
      </p>

      <h2>Contact</h2>
      <p>
        Email:{" "}
        <a href="mailto:kontakt@orka.app" className="text-primary hover:underline">
          kontakt@orka.app
        </a>
      </p>

      <h2>Commercial Register</h2>
      <p>
        Registry Court: [Local Court City]<br />
        Registration Number: HRB [Number]
      </p>

      <h2>VAT Identification Number</h2>
      <p>
        VAT identification number pursuant to &sect;27 a of the German VAT Act:
        DE [Number]
      </p>

      <h2>
        Responsible for content pursuant to &sect;55 Sec. 2 RStV
      </h2>
      <p>
        [First and Last Name]<br />
        [Street and Number]<br />
        [Postal Code City]
      </p>

      <h2>EU Dispute Resolution</h2>
      <p>
        The European Commission provides a platform for online dispute
        resolution (ODR):{" "}
        <a
          href="https://ec.europa.eu/consumers/odr"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          https://ec.europa.eu/consumers/odr
        </a>
      </p>
      <p>
        We are not willing or obliged to participate in dispute resolution
        proceedings before a consumer arbitration board.
      </p>

      <h2>Liability for Content</h2>
      <p>
        As a service provider, we are responsible for our own content on
        these pages in accordance with &sect;7 Sec. 1 TMG under general law.
        According to &sect;&sect;8 to 10 TMG, however, we are not obligated
        as a service provider to monitor transmitted or stored third-party
        information or to investigate circumstances that indicate illegal
        activity.
      </p>

      <h2>Liability for Links</h2>
      <p>
        Our website contains links to external third-party websites over
        whose content we have no influence. Therefore, we cannot accept any
        liability for this third-party content.
      </p>
    </>
  );
}
