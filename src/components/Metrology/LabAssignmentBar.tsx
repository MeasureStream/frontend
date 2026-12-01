/**
 * L'affidamento della MU a un laboratorio esterno per la taratura (ecosistema § 3.1 e § 3.6).
 *
 * In laboratorio va la MU intera, quindi si affidano insieme tutti i suoi sensori: gli utenti del
 * laboratorio ne vedono gli esemplari e ne trascrivono i certificati. Mentre la MU è fuori, le sue
 * assegnazioni ai punti di controllo si chiudono, perché i valori del bagno o della camera di
 * taratura non sono il processo; al rientro si riaprono. Il personale affida e registra il
 * rientro, il cliente vede dov'è la sua MU. Il server ricontrolla il ruolo.
 */
import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Col, Form, Row } from "react-bootstrap";
import { BsBuilding } from "react-icons/bs";
import { assignMuToLab, errorText, getItems, getLabs, returnMuFromLab } from "../../API/metrology/metrologyApi";
import type { ItemDTO, LabCompanyDTO } from "../../API/metrology/metrologyTypes";
import { useMetrologyProfile } from "../../API/metrology/useMetrologyProfile";
import { useI18n } from "../../i18n/I18nContext";

export function LabAssignmentBar({ muExtendedId }: { muExtendedId: number }) {
  const { t, locale } = useI18n();
  const profile = useMetrologyProfile();
  const staff = !!profile && !profile.lab && (profile.admin || profile.roles.length > 0);
  const [items, setItems] = useState<ItemDTO[] | null>(null);
  const [labs, setLabs] = useState<LabCompanyDTO[]>([]);
  const [open, setOpen] = useState(false);
  const [labId, setLabId] = useState("");
  const [note, setNote] = useState("");
  const [suspend, setSuspend] = useState(true);
  const [reopen, setReopen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getItems(muExtendedId).then(setItems).catch(() => setItems([]));
  }, [muExtendedId]);
  useEffect(load, [load]);
  useEffect(() => {
    getLabs()
      .then((all) => setLabs(all.filter((lab) => !lab.internal)))
      .catch(() => setLabs([]));
  }, []);

  const assigned = items?.find((item) => item.assignedLabId != null) ?? null;
  const lab = assigned ? labs.find((l) => l.id === assigned.assignedLabId) : undefined;
  const suspended = (items ?? []).reduce((n, item) => n + (item.suspendedAssignments ?? 0), 0);

  // Al cliente la barra serve solo se la sua MU è fuori; il personale la usa per affidarla.
  if (!items || (!assigned && !staff)) return null;

  const act = async (work: () => Promise<string>) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      setMessage(await work());
      setOpen(false);
      load();
    } catch (err) {
      setError(errorText(err, t("metrology.unreachable")));
    } finally {
      setBusy(false);
    }
  };

  const assign = () =>
    act(async () => {
      const result = await assignMuToLab({ muExtendedId, labId: Number(labId), note: note.trim() || null, suspendControlPoints: suspend });
      return t("labAssign.done", { lab: result.labName ?? "", n: result.controlPoints.length });
    });

  const returnFromLab = () =>
    act(async () => {
      const result = await returnMuFromLab({ muExtendedId, reopenControlPoints: reopen });
      const skipped = result.skipped.length ? ` ${t("labAssign.skipped", { n: result.skipped.length })}` : "";
      return t("labAssign.returned", { n: result.controlPoints.length }) + skipped;
    });

  return (
    <div className="ms-cfg-panel shadow-sm p-3 mb-3 small">
      <div className="d-flex flex-wrap align-items-center gap-2">
        <BsBuilding className="text-primary" />
        <strong>{t("labAssign.title")}</strong>
        {assigned ? (
          <span className="ms-pill ms-pill-pending">
            {t("labAssign.at", {
              lab: lab?.name ?? `#${assigned.assignedLabId}`,
              date: assigned.assignedLabAt ? new Date(assigned.assignedLabAt).toLocaleDateString(locale) : "—",
            })}
          </span>
        ) : (
          <span className="text-muted">{t("labAssign.none")}</span>
        )}
        <span className="flex-grow-1" />
        {staff && !assigned && (
          <Button size="sm" variant="outline-primary" disabled={busy} onClick={() => setOpen(!open)}>
            {t("labAssign.assign")}
          </Button>
        )}
        {staff && assigned && (
          <>
            <Form.Check
              type="checkbox"
              id={`lab-reopen-${muExtendedId}`}
              label={t("labAssign.reopen")}
              checked={reopen}
              onChange={(e) => setReopen(e.target.checked)}
            />
            <Button size="sm" variant="outline-success" disabled={busy} onClick={returnFromLab}>
              {t("labAssign.return")}
            </Button>
          </>
        )}
      </div>
      {assigned?.assignedLabNote && (
        <div className="text-muted mt-1">
          {t("labAssign.note")}: {assigned.assignedLabNote}
        </div>
      )}
      {assigned && suspended > 0 && <div className="text-muted mt-1">{t("labAssign.suspended", { n: suspended })}</div>}

      {open && !assigned && (
        <div className="mt-3">
          <p className="text-muted mb-2">{t("labAssign.help")}</p>
          {labs.length === 0 ? (
            <Alert variant="warning" className="py-1 px-2 mb-0">
              {t("labAssign.noLabs")}
            </Alert>
          ) : (
            <>
              <Row className="g-2">
                <Col md={5}>
                  <Form.Label className="small mb-1">{t("labAssign.lab")}</Form.Label>
                  <Form.Select size="sm" value={labId} onChange={(e) => setLabId(e.target.value)}>
                    <option value="">—</option>
                    {labs.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                        {l.accreditationNumber ? ` · ${l.accreditationBody ?? ""} ${l.accreditationNumber}` : ""}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={7}>
                  <Form.Label className="small mb-1">{t("labAssign.note")}</Form.Label>
                  <Form.Control size="sm" value={note} maxLength={300} placeholder={t("labAssign.notePlaceholder")} onChange={(e) => setNote(e.target.value)} />
                </Col>
              </Row>
              <Form.Check
                className="mt-2"
                type="checkbox"
                id={`lab-suspend-${muExtendedId}`}
                label={t("labAssign.suspend")}
                checked={suspend}
                onChange={(e) => setSuspend(e.target.checked)}
              />
              <div className="text-muted">{t("labAssign.suspendHelp")}</div>
              <div className="d-flex gap-2 mt-2">
                <Button size="sm" variant="primary" disabled={busy || !labId} onClick={assign}>
                  {t("labAssign.confirm")}
                </Button>
                <Button size="sm" variant="outline-secondary" disabled={busy} onClick={() => setOpen(false)}>
                  {t("labAssign.cancel")}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
      {message && (
        <Alert variant="success" className="py-1 px-2 mt-2 mb-0">
          {message}
        </Alert>
      )}
      {error && (
        <Alert variant="danger" className="py-1 px-2 mt-2 mb-0">
          {error}
        </Alert>
      )}
    </div>
  );
}
