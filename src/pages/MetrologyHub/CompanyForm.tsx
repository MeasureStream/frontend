/**
 * I dati di un'azienda cliente: il nome con cui compare nell'Hub, la ragione sociale, la sede
 * legale e i dati fiscali.
 *
 * Ragione sociale e sede vanno nei certificati: si copiano quando un certificato viene emesso,
 * e correggerle qui non cambia quelli già emessi. La forma di partita IVA e codice fiscale la
 * controlla il server, che risponde con il motivo se non torna.
 */
import { useState } from "react";
import { Button, Col, Form, Row } from "react-bootstrap";
import type { CompanyBody, CompanyDTO } from "../../API/metrology/metrologyTypes";
import { useI18n } from "../../i18n/I18nContext";
import type { TranslationKey } from "../../i18n/translations";

type Field = keyof CompanyBody;

/** I campi nell'ordine del modulo, con la larghezza della colonna e il limite del server. */
const FIELDS: { key: Field; label: TranslationKey; md: number; maxLength: number; mono?: boolean; type?: string }[] = [
  { key: "name", label: "registry.companies.name", md: 4, maxLength: 200 },
  { key: "legalName", label: "registry.companies.legalName", md: 4, maxLength: 200 },
  { key: "vatNumber", label: "registry.companies.vatNumber", md: 2, maxLength: 32, mono: true },
  { key: "fiscalCode", label: "registry.companies.fiscalCode", md: 2, maxLength: 16, mono: true },
  { key: "address", label: "registry.companies.address", md: 4, maxLength: 200 },
  { key: "postalCode", label: "registry.companies.postalCode", md: 2, maxLength: 16 },
  { key: "city", label: "registry.companies.city", md: 3, maxLength: 100 },
  { key: "province", label: "registry.companies.province", md: 1, maxLength: 4 },
  { key: "country", label: "registry.companies.country", md: 2, maxLength: 2 },
  { key: "pec", label: "registry.companies.pec", md: 4, maxLength: 200, type: "email" },
  { key: "sdiCode", label: "registry.companies.sdiCode", md: 2, maxLength: 7, mono: true },
];

const fromCompany = (c?: CompanyDTO | null): Record<Field, string> =>
  Object.fromEntries(FIELDS.map(({ key }) => [key, (c?.[key] as string | null | undefined) ?? (key === "country" && !c ? "IT" : "")])) as Record<Field, string>;

interface Props {
  /** L'azienda da correggere; senza, il modulo ne crea una nuova. */
  initial?: CompanyDTO | null;
  busy: boolean;
  onSubmit: (body: CompanyBody) => void;
  onCancel?: () => void;
}

export function CompanyForm({ initial, busy, onSubmit, onCancel }: Props) {
  const { t } = useI18n();
  const [form, setForm] = useState<Record<Field, string>>(() => fromCompany(initial));

  const submit = () => {
    const body = Object.fromEntries(FIELDS.map(({ key }) => [key, form[key].trim() || null])) as CompanyBody;
    onSubmit({ ...body, name: form.name.trim() });
  };

  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && form.name.trim()) submit();
      }}
    >
      <Row className="g-2 align-items-end">
        {FIELDS.map(({ key, label, md, maxLength, mono, type }) => (
          <Col md={md} key={key}>
            <Form.Label className="small mb-0">
              {t(label)}
              {key === "name" && " *"}
            </Form.Label>
            <Form.Control
              size="sm"
              type={type ?? "text"}
              className={mono ? "font-monospace" : undefined}
              maxLength={maxLength}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </Col>
        ))}
        <Col md={6} className="d-flex gap-2">
          <Button size="sm" type="submit" disabled={busy || !form.name.trim()}>
            {initial ? t("registry.save") : t("registry.add")}
          </Button>
          {onCancel && (
            <Button size="sm" variant="outline-secondary" disabled={busy} onClick={onCancel}>
              {t("registry.cancel")}
            </Button>
          )}
        </Col>
      </Row>
    </Form>
  );
}

/** «Via Roma 1, 10121 Torino (TO), IT»: la sede in una riga, senza i pezzi che mancano. */
export function addressLine(c: { address?: string | null; postalCode?: string | null; city?: string | null; province?: string | null; country?: string | null }): string {
  const town = [c.postalCode, c.city].filter(Boolean).join(" ");
  const withProvince = town && c.province ? `${town} (${c.province})` : town;
  return [c.address, withProvince, c.country].filter(Boolean).join(", ");
}
