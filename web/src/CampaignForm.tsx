import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react';
import { flushSync } from 'react-dom';
import {
  api,
  ApiError,
  type Campaign,
  type CampaignDraft,
  type CampaignInput,
  type Forecast,
  type Segment,
} from './api';
import { Progress, Ticker } from './components';
import { COUNTRY_LABELS, DEVICE_LABELS, SLOT_LABELS, formatNumber } from './format';
import { locale, t } from './i18n';

const DAYPARTS: Array<[string, string, number[]]> = [
  ['night', t('Night (00-05)'), [0, 1, 2, 3, 4, 5]],
  ['morning', t('Morning (06-11)'), [6, 7, 8, 9, 10, 11]],
  ['afternoon', t('Afternoon (12-17)'), [12, 13, 14, 15, 16, 17]],
  ['evening', t('Evening (18-23)'), [18, 19, 20, 21, 22, 23]],
];

const WEEKDAYS: Array<[string, string]> = [
  ['1', t('Mon')],
  ['2', t('Tue')],
  ['3', t('Wed')],
  ['4', t('Thu')],
  ['5', t('Fri')],
  ['6', t('Sat')],
  ['0', t('Sun')],
];

const STEPS = [t('Basics'), t('Targeting'), t('Schedule'), t('Budget')];

type CSSVars = React.CSSProperties & Record<`--${string}`, number | string>;

const WARNINGS: Record<string, string> = {
  NO_HISTORY: t('There is no traffic history for this targeting yet.'),
  BID_BELOW_FLOOR: t('This bid is under the auction minimum, so the campaign won’t deliver.'),
  NOT_ENOUGH_INVENTORY: t('There may not be enough matching traffic to reach the goal.'),
  BUDGET_BELOW_GOAL: t('This budget buys fewer impressions than the goal.'),
  LIMITS_BELOW_GOAL: t('Your daily limits or frequency cap are below what the goal needs.'),
  AUDIENCE_NEEDS_CONSENT: t('Audiences only include viewers who consented.'),
};

const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });

const ForecastPanel = ({ forecast }: { forecast: Forecast | null }) => (
  <aside className="forecast" aria-live="polite">
    <h3>{t('Forecast')}</h3>
    {forecast ? (
      <>
        <dl>
          <div>
            <dt>{t('Impressions')}</dt>
            <dd>
              <Ticker value={forecast.lowImpressions} format={compact.format} />
              {' – '}
              <Ticker value={forecast.highImpressions} format={compact.format} />
            </dd>
          </div>
          <div>
            <dt>{t('Reach')}</dt>
            <dd>
              <Ticker
                value={forecast.expectedReach}
                format={(value) => t('{value} viewers', { value: compact.format(value) })}
              />
            </dd>
          </div>
          <div>
            <dt>{t('Average views')}</dt>
            <dd>
              <Ticker
                value={forecast.averageFrequency}
                format={(value) => (Math.round(value * 10) / 10).toLocaleString(locale)}
              />
            </dd>
          </div>
          <div>
            <dt>{t('Of your goal')}</dt>
            <dd>
              <Ticker
                value={forecast.goalDeliveryRate}
                format={(value) => `${Math.round(value * 100)}%`}
              />
            </dd>
          </div>
        </dl>
        <Progress label={t('Of your goal')} rate={Math.min(forecast.goalDeliveryRate, 1)} />
        {forecast.warnings.map((warning) => (
          <p key={warning} className="hint">
            {WARNINGS[warning] ?? warning}
          </p>
        ))}
      </>
    ) : (
      <p className="hint">{t('Calculating…')}</p>
    )}
  </aside>
);

const toDateInput = (value: Date | string): string => new Date(value).toISOString().slice(0, 10);

/** A country's flag, made from its two-letter code. */
const flag = (code: string): string =>
  String.fromCodePoint(...[...code].map((letter) => 0x1f1a5 + letter.charCodeAt(0)));

/** Checkboxes drawn as pills that light up when chosen. */
const Chips = ({
  legend,
  options,
  selected,
  onChange,
  hint,
}: {
  legend: string;
  options: Array<[string, string, string?]>;
  selected: string[];
  onChange: (values: string[]) => void;
  hint?: string;
}) => (
  <fieldset className="chips">
    <legend>{legend}</legend>
    {options.map(([value, label, icon]) => (
      <label key={value} className="chip">
        <input
          type="checkbox"
          checked={selected.includes(value)}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? [...selected, value]
                : selected.filter((item) => item !== value),
            )
          }
        />
        {icon && <span aria-hidden="true">{icon}</span>}
        {label}
      </label>
    ))}
    {hint && selected.length === 0 && <span className="chips-hint">{hint}</span>}
  </fieldset>
);

/** Radio buttons drawn as a segmented control. */
const Choice = <T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: Array<[T, string]>;
  value: T;
  onChange: (value: T) => void;
}) => (
  <fieldset className="choice">
    <legend>{legend}</legend>
    <div className="segmented">
      {options.map(([option, label]) => (
        <label key={option}>
          <input
            type="radio"
            name={legend}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {label}
        </label>
      ))}
    </div>
  </fieldset>
);

const sortHours = (hours: Iterable<number>): number[] => [...new Set(hours)].sort((a, b) => a - b);

/**
 * The 24 hours of a day as cells: click one, or press on one and drag across
 * others to switch them all the same way. Each cell is a checkbox for keyboards.
 */
const HourStrip = ({
  hours,
  setHours,
}: {
  hours: number[];
  setHours: Dispatch<SetStateAction<number[]>>;
}) => {
  const painting = useRef<boolean | null>(null);

  useEffect(() => {
    const stop = () => {
      painting.current = null;
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, []);

  const set = (hour: number, on: boolean) =>
    setHours((current) =>
      on ? sortHours([...current, hour]) : current.filter((item) => item !== hour),
    );

  // Found from the pointer's position, so dragging works with touch as well as a mouse.
  const hourAt = (x: number, y: number): number | null => {
    const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-hour]');
    return cell ? Number(cell.dataset.hour) : null;
  };

  return (
    <div
      className="hour-strip"
      onPointerDown={(event) => {
        const hour = hourAt(event.clientX, event.clientY);
        if (hour === null) return;
        event.preventDefault();
        painting.current = !hours.includes(hour);
        set(hour, painting.current);
      }}
      onPointerMove={(event) => {
        if (painting.current === null) return;
        const hour = hourAt(event.clientX, event.clientY);
        if (hour !== null) set(hour, painting.current);
      }}
    >
      {Array.from({ length: 24 }, (_, hour) => {
        const time = `${String(hour).padStart(2, '0')}:00`;
        return (
          <label
            key={hour}
            className="hour"
            data-hour={hour}
            title={time}
            // A pointer press was handled above; only keyboards toggle through the click.
            onClick={(event) => event.detail > 0 && event.preventDefault()}
          >
            <input
              type="checkbox"
              aria-label={time}
              checked={hours.includes(hour)}
              onChange={(event) => set(hour, event.target.checked)}
            />
            <span aria-hidden="true">{hour % 6 === 0 ? time : ''}</span>
          </label>
        );
      })}
    </div>
  );
};

const CampaignForm = ({
  campaign,
  draft,
  onClose,
  onSaved,
}: {
  campaign?: Campaign;
  /** Starting values from the assistant, saved as a new campaign. */
  draft?: CampaignDraft;
  onClose: () => void;
  onSaved: (id: string) => void;
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const today = new Date();
  const initial: Partial<Omit<CampaignInput, 'status'>> | undefined = campaign ?? draft?.input;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [advertiser, setAdvertiser] = useState(initial?.advertiser ?? '');
  const [budget, setBudget] = useState(
    initial?.budgetCents ? String(initial.budgetCents / 100) : '10000',
  );
  const [cpm, setCpm] = useState(initial?.cpmCents ? String(initial.cpmCents / 100) : '20');
  const [startsAt, setStartsAt] = useState(toDateInput(initial?.startsAt ?? today));
  const [endsAt, setEndsAt] = useState(
    toDateInput(initial?.endsAt ?? new Date(today.getTime() + 30 * 86_400_000)),
  );
  const [countries, setCountries] = useState(initial?.targetCountries ?? []);
  const [genres, setGenres] = useState(initial?.targetGenres ?? []);
  const [devices, setDevices] = useState(initial?.targetDevices ?? []);
  const [slots, setSlots] = useState(initial?.targetSlots ?? []);
  const [segmentIds, setSegmentIds] = useState(initial?.targetSegmentIds ?? []);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [deliveryType, setDeliveryType] = useState(initial?.deliveryType ?? 'GUARANTEED');
  const [pacingMode, setPacingMode] = useState(initial?.pacingMode ?? 'EVEN');
  const [dailyBudget, setDailyBudget] = useState(
    initial?.dailyBudgetCents ? String(initial.dailyBudgetCents / 100) : '',
  );
  const [dailyTarget, setDailyTarget] = useState(String(initial?.dailyImpressionTarget ?? ''));
  const [frequencyCap, setFrequencyCap] = useState(String(initial?.frequencyCapPerDay ?? ''));
  const [category, setCategory] = useState(initial?.competitiveCategory ?? '');
  const [hours, setHours] = useState(sortHours(initial?.activeHours ?? []));
  const [weekdays, setWeekdays] = useState((initial?.activeDays ?? []).map(String));
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [allGenres, setAllGenres] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    api
      .shows()
      .then((shows) => setAllGenres([...new Set(shows.map((show) => show.genre))].sort()))
      .catch(() => setAllGenres([]));
    api
      .segments()
      .then(setSegments)
      .catch(() => setSegments([]));
  }, []);

  const budgetCents = Math.round(Number(budget) * 100);
  const cpmCents = Math.round(Number(cpm) * 100);
  const impressionGoal = cpmCents > 0 ? Math.floor((budgetCents / cpmCents) * 1000) : 0;

  const input: CampaignInput = {
    title,
    advertiser,
    budgetCents,
    cpmCents,
    impressionGoal,
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(endsAt).toISOString(),
    targetCountries: countries,
    targetGenres: genres,
    targetDevices: devices,
    targetSlots: slots,
    targetSegmentIds: segmentIds,
    deliveryType,
    pacingMode,
    dailyBudgetCents: dailyBudget ? Math.round(Number(dailyBudget) * 100) : null,
    dailyImpressionTarget: pacingMode === 'CUSTOM' && dailyTarget ? Number(dailyTarget) : null,
    frequencyCapPerDay: frequencyCap ? Number(frequencyCap) : null,
    activeHours: hours,
    activeDays: weekdays.map(Number),
    competitiveCategory: category,
  };

  // The name and advertiser don't change a forecast, so they don't trigger one.
  const forecastKey = JSON.stringify({ ...input, title: '', advertiser: '' });

  useEffect(() => {
    if (impressionGoal <= 0) return undefined;

    const timer = window.setTimeout(() => {
      api
        .forecast({ ...input, title: 'Forecast', advertiser: 'Forecast' })
        .then(setForecast)
        .catch(() => setForecast(null));
    }, 350);
    return () => window.clearTimeout(timer);
    // The key already covers every field the forecast uses.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forecastKey]);

  /** Shows the first field that still needs fixing, switching to its step. */
  const firstProblem = (within: ParentNode): boolean => {
    const field = within.querySelector<HTMLInputElement>('input:invalid, select:invalid');
    if (!field) return false;
    const index = Number(field.closest<HTMLElement>('[data-step]')?.dataset.step ?? step);
    flushSync(() => setStep(index));
    field.reportValidity();
    return true;
  };

  /** Moves to a step. Going forward first checks every step on the way. */
  const goTo = (target: number) => {
    for (let index = step; index < target; index += 1) {
      const passed = form.current?.querySelector(`[data-step="${index}"]`);
      if (passed && firstProblem(passed)) return;
    }
    setStep(target);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.current && firstProblem(form.current)) return;
    setSaving(true);
    setError('');

    try {
      const saved = campaign ? await api.update(campaign.id, input) : await api.create(input);
      onSaved(saved.id);
    } catch (reason) {
      const fields = reason instanceof ApiError ? Object.values(reason.fields ?? {}).flat() : [];
      setError(fields[0] ?? (reason as Error).message);
      setSaving(false);
    }
  };

  const isLast = step === STEPS.length - 1;

  return (
    <dialog ref={dialog} className="sheet" onClose={onClose} aria-labelledby="form-title">
      <form ref={form} noValidate onSubmit={(event) => void submit(event)}>
        <header className="sheet-header">
          <h2 id="form-title">{campaign ? t('Edit campaign') : t('New campaign')}</h2>
          <ol className="steps" style={{ '--done': step / (STEPS.length - 1) } as CSSVars}>
            {STEPS.map((name, index) => (
              <li key={name}>
                <button
                  type="button"
                  aria-current={index === step ? 'step' : undefined}
                  data-done={index < step || undefined}
                  onClick={() => goTo(index)}
                >
                  <span className="step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  {name}
                </button>
              </li>
            ))}
          </ol>
        </header>

        <div className="sheet-body">
          <div className="sheet-steps">
            <section data-step="0" hidden={step !== 0} className="step">
              {draft && (
                <div className="notice">
                  <p>
                    <strong>{t('Drafted by the AI assistant from your brief.')}</strong>{' '}
                    {t('Check every field before you create it.')}
                  </p>
                  {draft.assumptions.length > 0 && (
                    <ul className="small">
                      {draft.assumptions.map((assumption) => (
                        <li key={assumption}>{assumption}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div className="fields">
                <label className="wide">
                  {t('Campaign name')}
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    minLength={3}
                  />
                </label>
                <label className="wide">
                  {t('Advertiser')}
                  <input
                    value={advertiser}
                    onChange={(e) => setAdvertiser(e.target.value)}
                    required
                    minLength={2}
                  />
                </label>
                <label className="wide">
                  {t('Competitive category (optional)')}
                  <input
                    value={category}
                    placeholder={t('For example, Automotive')}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </label>
              </div>
            </section>

            <section data-step="1" hidden={step !== 1} className="step">
              <p className="hint">{t('Leave a targeting group empty to run everywhere.')}</p>
              <Chips
                legend={t('Ad slots')}
                options={Object.entries(SLOT_LABELS)}
                selected={slots}
                onChange={setSlots}
              />
              <Chips
                legend={t('Countries')}
                options={Object.entries(COUNTRY_LABELS).map(([code, name]) => [
                  code,
                  name,
                  flag(code),
                ])}
                selected={countries}
                onChange={setCountries}
              />
              <Chips
                legend={t('Devices')}
                options={Object.entries(DEVICE_LABELS)}
                selected={devices}
                onChange={setDevices}
              />
              {segments.length > 0 && (
                <Chips
                  legend={t('Audiences')}
                  options={segments.map(({ id, name }) => [id, name])}
                  selected={segmentIds}
                  onChange={setSegmentIds}
                />
              )}
              <Chips
                legend={t('Show genres')}
                options={allGenres.map((genre) => [genre, genre])}
                selected={genres}
                onChange={setGenres}
              />
            </section>

            <section data-step="2" hidden={step !== 2} className="step">
              <div className="fields">
                <label>
                  {t('Starts')}
                  <input
                    type="date"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    required
                  />
                </label>
                <label>
                  {t('Ends')}
                  <input
                    type="date"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    required
                  />
                </label>
              </div>
              <fieldset className="chips">
                <legend>
                  {t('Times of day')}{' '}
                  <span className="muted">{hours.length === 0 ? t('All day') : ''}</span>
                </legend>
                {DAYPARTS.map(([id, label, block]) => {
                  const all = block.every((hour) => hours.includes(hour));
                  return (
                    <button
                      key={id}
                      type="button"
                      className="chip"
                      aria-pressed={all}
                      onClick={() =>
                        setHours((current) =>
                          all
                            ? current.filter((hour) => !block.includes(hour))
                            : sortHours([...current, ...block]),
                        )
                      }
                    >
                      {label}
                    </button>
                  );
                })}
              </fieldset>
              <HourStrip hours={hours} setHours={setHours} />
              <Chips
                legend={t('Days')}
                options={WEEKDAYS}
                selected={weekdays}
                onChange={setWeekdays}
                hint={t('Every day')}
              />
            </section>

            <section data-step="3" hidden={step !== 3} className="step">
              <Choice
                legend={t("How it's bought")}
                options={[
                  ['GUARANTEED', t('Guaranteed delivery')],
                  ['AUCTION', t('Auction: bid for spare traffic')],
                ]}
                value={deliveryType}
                onChange={setDeliveryType}
              />
              <div className="fields">
                <label>
                  {t('Budget (€)')}
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    required
                  />
                </label>
                <label>
                  {deliveryType === 'AUCTION'
                    ? t('Highest bid (€ per 1,000 impressions)')
                    : t('CPM (€ per 1,000 impressions)')}
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={cpm}
                    onChange={(e) => setCpm(e.target.value)}
                    required
                  />
                </label>
              </div>
              <p className="hint">
                {t('This budget buys about')} <strong>{formatNumber(impressionGoal)}</strong>{' '}
                {t('impressions.')}
              </p>
              <Choice
                legend={t('Pacing')}
                options={[
                  ['EVEN', t('Even across the dates')],
                  ['ASAP', t('As fast as possible')],
                  ['CUSTOM', t('Daily target')],
                ]}
                value={pacingMode}
                onChange={setPacingMode}
              />
              <div className="fields">
                {pacingMode === 'CUSTOM' && (
                  <label>
                    {t('Impressions per day')}
                    <input
                      type="number"
                      min="1"
                      value={dailyTarget}
                      onChange={(e) => setDailyTarget(e.target.value)}
                      required
                    />
                  </label>
                )}
                <label>
                  {t('Daily budget (€, optional)')}
                  <input
                    type="number"
                    min="1"
                    value={dailyBudget}
                    onChange={(e) => setDailyBudget(e.target.value)}
                  />
                </label>
                <label>
                  {t('Most views per viewer per day (optional)')}
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={frequencyCap}
                    onChange={(e) => setFrequencyCap(e.target.value)}
                  />
                </label>
              </div>
            </section>
          </div>

          <ForecastPanel forecast={forecast} />
        </div>

        <footer className="sheet-footer">
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="button" onClick={onClose}>
            {t('Cancel')}
          </button>
          <span className="sheet-spacer" />
          {step > 0 && (
            <button type="button" className="button" onClick={() => setStep(step - 1)}>
              {t('Back')}
            </button>
          )}
          {isLast ? (
            <button
              type="submit"
              className="button primary progress-button"
              aria-busy={saving}
              disabled={saving}
            >
              <span className="progress-fill" aria-hidden="true" />
              <span>
                {saving ? t('Saving…') : campaign ? t('Save changes') : t('Create campaign')}
              </span>
            </button>
          ) : (
            <>
              {campaign && (
                <button type="submit" className="button" disabled={saving}>
                  {t('Save changes')}
                </button>
              )}
              <button type="button" className="button primary" onClick={() => goTo(step + 1)}>
                {t('Next')}
              </button>
            </>
          )}
        </footer>
      </form>
    </dialog>
  );
};

export default CampaignForm;
