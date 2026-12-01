/**
 * La lista di controllo della verifica di un certificato esterno (ISO/IEC 17025 § 7.8).
 *
 * Chi verifica conferma voce per voce che il documento contenga ciò che la norma chiede a chi lo
 * emette (metodo, condizioni, incertezza, riferibilità, accreditamento, chi autorizza), oltre a
 * confrontare i dati trascritti. «Non applicabile» vale solo dove la norma lo ammette, e chiede il
 * motivo; il server ricontrolla tutto e registra la lista nel certificato, bloccata dopo la
 * verifica.
 */
import { useState } from "react";
import { Button, Form, Table } from "react-bootstrap";
import type { CertificateDetailDTO, ChecklistAnswer, ChecklistKey, VerificationChecklistRequest } from "../../API/metrology/metrologyTypes";
import { useI18n } from "../../i18n/I18nContext";
import type { TranslationKey } from "../../i18n/translations";

/** Le voci, nell'ordine del server (VerificationChecklist.ITEMS), con quelle che ammettono «non applicabile». */
export const CHECKLIST: { key: ChecklistKey; notApplicable: boolean }[] = [
  { key: "dataMatch", notApplicable: false },
  { key: "method", notApplicable: false },
  { key: "conditions", notApplicable: true },
  { key: "uncertainty", notApplicable: false },
  { key: "traceability", notApplicable: false },
  { key: "accreditation", notApplicable: true },
  { key: "authorization", notApplicable: false },
];

const label = (key: ChecklistKey) => `verifyChecklist.item.${key}` as TranslationKey;

interface Props {
  busy: boolean;
  onConfirm: (checklist: VerificationChecklistRequest) => void;
  onCancel: () => void;
}

export function VerificationChecklistPanel({ busy, onConfirm, onCancel }: Props) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<Partial<Record<ChecklistKey, ChecklistAnswer>>>({});
  const [notes, setNotes] = useState("");

  const complete = CHECKLIST.every((item) => answers[item.key]);
  const needsReason = CHECKLIST.some((item) => answers[item.key] === "NOT_APPLICABLE");
  const ready = complete && (!needsReason || notes.trim().length > 0);

  return (
    <div className="ms-tile rounded shadow-sm border-0 p-3 mb-3">
      <h6 className="fw-bold text-uppercase text-muted small">{t("verifyChecklist.title")}</h6>
      <p className="small text-muted">{t("verifyChecklist.intro")}</p>
      <Table size="sm" className="small mb-2 align-middle">
        <tbody>
          {CHECKLIST.map((item) => (
            <tr key={item.key}>
              <td>{t(label(item.key))}</td>
              <td className="text-nowrap">
                <Form.Check
                  inline
                  type="radio"
                  id={`check-${item.key}-ok`}
                  name={`check-${item.key}`}
                  label={t("verifyChecklist.ok")}
                  checked={answers[item.key] === "OK"}
                  onChange={() => setAnswers({ ...answers, [item.key]: "OK" })}
                />
                {item.notApplicable && (
                  <Form.Check
                    inline
                    type="radio"
                    id={`check-${item.key}-na`}
                    name={`check-${item.key}`}
                    label={t("verifyChecklist.na")}
                    checked={answers[item.key] === "NOT_APPLICABLE"}
                    onChange={() => setAnswers({ ...answers, [item.key]: "NOT_APPLICABLE" })}
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      {needsReason && (
        <Form.Group className="mb-2">
          <Form.Label className="small mb-1">{t("verifyChecklist.notes")}</Form.Label>
          <Form.Control size="sm" as="textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <Form.Text>{t("verifyChecklist.notesHelp")}</Form.Text>
        </Form.Group>
      )}
      <div className="d-flex gap-2">
        <Button size="sm" variant="success" disabled={busy || !ready} onClick={() => onConfirm({ items: answers, notes: notes.trim() || null })}>
          {t("verifyChecklist.confirm")}
        </Button>
        <Button size="sm" variant="outline-secondary" disabled={busy} onClick={onCancel}>
          {t("verifyChecklist.cancel")}
        </Button>
      </div>
    </div>
  );
}

/** La lista registrata, nella cronologia del certificato. */
export function RecordedChecklist({ certificate }: { certificate: CertificateDetailDTO }) {
  const { t } = useI18n();
  const recorded = certificate.verificationChecklist;
  if (!recorded) return null;
  if (recorded.source === "RECOGNIZED_LAB") {
    return <div className="mt-2">{t("verifyChecklist.bySignature", { reason: recorded.reason ?? "" })}</div>;
  }
  return (
    <div className="mt-2">
      <div className="fw-semibold">{t("verifyChecklist.recorded")}</div>
      <ul className="mb-0">
        {CHECKLIST.map((item) => (
          <li key={item.key}>
            {recorded.items?.[item.key] === "NOT_APPLICABLE" ? `${t("verifyChecklist.na")}: ` : "✓ "}
            {t(label(item.key))}
          </li>
        ))}
      </ul>
      {recorded.notes && <div className="text-muted">{recorded.notes}</div>}
    </div>
  );
}
