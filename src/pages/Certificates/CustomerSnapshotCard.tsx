/**
 * Il cliente del certificato, com'era quando è stato copiato dall'anagrafica.
 *
 * Si copia quando il certificato viene emesso (ISO/IEC 17025 § 7.8.2.1 e) e poi non segue più
 * l'anagrafica: un'azienda che trasloca non cambia i certificati che ha già ricevuto. Un
 * certificato interno lo copia quando nasce la bozza, insieme al DCC e al PDF che lo riportano;
 * uno esterno lo aggiorna fino alla verifica.
 */
import type { CertificateDetailDTO } from "../../API/metrology/metrologyTypes";
import { useI18n } from "../../i18n/I18nContext";
import { addressLine } from "../MetrologyHub/CompanyForm";

/** Gli stati in cui il contenuto è bloccato anche nel database (trigger `certificate_content_locked`). */
const LOCKED = new Set(["SIGNED", "VERIFIED", "EFFECTIVE", "SUPERSEDED", "SUPERSEDED_BY_CONFIG", "INVALIDATED"]);

export function CustomerSnapshotCard({ certificate }: { certificate: CertificateDetailDTO }) {
  const { t, locale } = useI18n();
  const customer = certificate.customer;

  if (!customer) {
    return (
      <div className="ms-tile rounded shadow-sm border-0 p-4 mb-3">
        <h6 className="fw-bold text-uppercase text-muted small">{t("certPage.customer.title")}</h6>
        <p className="small text-muted mb-0">{t("certPage.customer.none")}</p>
      </div>
    );
  }

  const date = customer.capturedAt ? new Date(customer.capturedAt).toLocaleDateString(locale) : "—";
  const note = LOCKED.has(certificate.status)
    ? t("certPage.customer.frozen", { date })
    : certificate.kind === "INTERNAL"
      ? t("certPage.customer.withDocuments", { date })
      : t("certPage.customer.followsUntilVerify", { date });
  const fiscal = [
    customer.vatNumber && t("certPage.customer.vat", { value: customer.vatNumber }),
    customer.fiscalCode && customer.fiscalCode !== customer.vatNumber && t("certPage.customer.fiscalCode", { value: customer.fiscalCode }),
    customer.pec && t("certPage.customer.pec", { value: customer.pec }),
    customer.sdiCode && t("certPage.customer.sdi", { value: customer.sdiCode }),
  ].filter(Boolean);
  const address = addressLine(customer);

  return (
    <div className="ms-tile rounded shadow-sm border-0 p-4 mb-3">
      <h6 className="fw-bold text-uppercase text-muted small">{t("certPage.customer.title")}</h6>
      <div className="fw-semibold">{customer.legalName ?? customer.name}</div>
      {customer.legalName && customer.legalName !== customer.name && <div className="small text-muted">{customer.name}</div>}
      {customer.source === "LAB" && <div className="small">{t("certPage.customer.lab")}</div>}
      {address && <div className="small">{address}</div>}
      {fiscal.length > 0 && <div className="small font-monospace">{fiscal.join(" · ")}</div>}
      <div className="small text-muted mt-2">{note}</div>
    </div>
  );
}
