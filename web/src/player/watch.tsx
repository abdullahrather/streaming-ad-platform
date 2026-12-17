import { StrictMode, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import { COUNTRY_LABELS, DEVICE_LABELS } from '../format';
import { playAd, requestAd, type AdBreakRequest, type VastAd } from './ad-sdk';
import './watch.css';

interface Show {
  id: string;
  title: string;
  genre: string;
  videoUrl: string;
  posterUrl: string;
}

interface LogLine {
  id: number;
  time: string;
  text: string;
}

type Slot = AdBreakRequest['slot'];

const SLOT_NAMES: Record<Slot, string> = {
  PRE_ROLL: 'Pre-roll',
  MID_ROLL: 'Mid-roll',
  POST_ROLL: 'Post-roll',
};

const EVENT_NAMES: Record<string, string> = {
  impression: 'Impression counted',
  start: 'Ad started',
  firstQuartile: 'Reached 25%',
  midpoint: 'Reached 50%',
  thirdQuartile: 'Reached 75%',
  complete: 'Watched to the end',
};

const VIEWER_KEY = 'northlight-viewer';
const CONSENT_KEY = 'northlight-consent';
const MID_ROLL_ADS = 2;

/** True when the visitor asked for reduced motion. */
const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Seconds as m:ss, the way ad countdowns show them. */
const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Each show's art has its own name, so its poster can grow into the player. */
const artName = (show: Show): string => `art-${show.id}`;

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
  </svg>
);

const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const store = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice then lasts for this visit.
  }
};

const viewerId = (): string => {
  const existing = stored(VIEWER_KEY);
  if (existing) return existing;

  const id = crypto.randomUUID();
  store(VIEWER_KEY, id);
  return id;
};

/** A real site would get this from its own server, which holds the ad server key. */
const playerToken = async (consent: boolean): Promise<string> => {
  const response = await fetch('/player/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ viewerId: viewerId(), consent }),
  });
  if (!response.ok) throw new Error('Ads are not available on this site.');

  const { data } = (await response.json()) as { data: { token: string } };
  return data.token;
};

const Watch = ({ show, onBack }: { show: Show; onBack: () => void }) => {
  const episode = useRef<HTMLVideoElement>(null);
  const adVideo = useRef<HTMLVideoElement>(null);
  const midRollDone = useRef(false);
  const nextLine = useRef(0);

  const [country, setCountry] = useState('DE');
  const [device, setDevice] = useState('CTV');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [currentAd, setCurrentAd] = useState<VastAd | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [adPosition, setAdPosition] = useState({ index: 1, total: 1 });
  const [adProgress, setAdProgress] = useState(0);
  const [log, setLog] = useState<LogLine[]>([]);
  const [consent, setConsent] = useState(stored(CONSENT_KEY) === 'yes');

  const write = (text: string): void => {
    nextLine.current += 1;
    const line = {
      id: nextLine.current,
      time: new Date().toLocaleTimeString('en-GB'),
      text,
    };
    setLog((lines) => [line, ...lines].slice(0, 40));
  };

  /** Plays one ad. Returns false when there's nothing to play. */
  const playOne = async (slot: Slot, breakId: string, token: string): Promise<boolean> => {
    const ad = await requestAd({
      serverUrl: '/vast',
      token,
      showId: show.id,
      slot,
      country,
      device,
      breakId,
    });
    if (!ad || !adVideo.current) {
      write('No eligible ad for this position');
      return false;
    }

    write(`Serving ${ad.advertiser}: ${ad.title}`);
    setAdProgress(0);
    setSecondsLeft(0);
    setCurrentAd(ad);
    await playAd(adVideo.current, ad, {
      onEvent: (event) => write(EVENT_NAMES[event] ?? event),
      onProgress: setSecondsLeft,
    });
    return true;
  };

  /** Runs one ad break. Any problem falls through to the show. */
  const runAdBreak = async (slot: Slot, ads = 1): Promise<void> => {
    write(`${SLOT_NAMES[slot]} break: asking the ad server`);
    try {
      const breakId = crypto.randomUUID();
      const token = await playerToken(consent);
      for (let position = 0; position < ads; position += 1) {
        setAdPosition({ index: position + 1, total: ads });
        if (!(await playOne(slot, breakId, token))) break;
      }
    } catch (error) {
      write(`Skipped: ${(error as Error).message}`);
    } finally {
      setCurrentAd(null);
    }
  };

  const saveConsent = (allowed: boolean): void => {
    setConsent(allowed);
    store(CONSENT_KEY, allowed ? 'yes' : 'no');
  };

  /** Saying no later also deletes the profile built while it was yes. */
  const changeConsent = async (allowed: boolean): Promise<void> => {
    saveConsent(allowed);
    if (allowed) return;
    const token = await playerToken(false);
    await fetch(`/player/profile?token=${encodeURIComponent(token)}`, { method: 'DELETE' });
    write('Consent withdrawn: viewing profile deleted');
  };

  const downloadData = async (): Promise<void> => {
    const token = await playerToken(consent);
    const response = await fetch(`/player/data?token=${encodeURIComponent(token)}`);
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = 'viewer-data.json';
    link.click();
    URL.revokeObjectURL(url);
    write('Your data was downloaded');
  };

  const deleteData = async (): Promise<void> => {
    const token = await playerToken(false);
    await fetch(`/player/data?token=${encodeURIComponent(token)}`, { method: 'DELETE' });
    saveConsent(false);
    write('Everything held about you was deleted');
  };

  const start = async (): Promise<void> => {
    setStarted(true);
    await runAdBreak('PRE_ROLL');
    write('Show started');
    await episode.current?.play().catch(() => undefined);
  };

  const onTimeUpdate = (): void => {
    const video = episode.current;
    if (!video?.duration || midRollDone.current) return;
    if (video.currentTime / video.duration < 0.5) return;

    midRollDone.current = true;
    video.pause();
    void runAdBreak('MID_ROLL', MID_ROLL_ADS).then(() => {
      write('Show resumed');
      return video.play().catch(() => undefined);
    });
  };

  const onEnded = async (): Promise<void> => {
    write('Show ended');
    await runAdBreak('POST_ROLL');
    setFinished(true);
  };

  const learnMore = (): void => {
    if (!currentAd) return;
    write('Viewer clicked the ad');
    window.open(currentAd.clickThroughUrl, '_blank', 'noopener');
  };

  return (
    <main className="watch">
      <div className="backdrop" aria-hidden="true">
        <img src={show.posterUrl} alt="" />
      </div>

      <button type="button" className="back" onClick={onBack}>
        ← All shows
      </button>
      <header className="show-head">
        <p className="eyebrow">{show.genre}</p>
        <h1>{show.title}</h1>
        <p className="quiet">Episode 1 · Ads play before, during and after.</p>
      </header>

      <div className="stage">
        <div className="screen" style={{ viewTransitionName: artName(show) }}>
          <video
            ref={episode}
            src={show.videoUrl}
            poster={show.posterUrl}
            controls={started && !currentAd}
            hidden={Boolean(currentAd)}
            playsInline
            onTimeUpdate={onTimeUpdate}
            onEnded={() => void onEnded()}
          />
          <video
            ref={adVideo}
            hidden={!currentAd}
            playsInline
            aria-label="Advertisement"
            onTimeUpdate={(event) => {
              const { currentTime, duration } = event.currentTarget;
              if (duration) setAdProgress(currentTime / duration);
            }}
          />

          {currentAd && (
            <div className="ad-ui">
              <p className="ad-count">
                <span className="ad-badge">Ad</span>
                {adPosition.total > 1 && `${adPosition.index} of ${adPosition.total} · `}
                {secondsLeft > 0 && clock(secondsLeft)}
              </p>
              <div className="ad-foot">
                <p className="ad-who">
                  <strong>{currentAd.advertiser}</strong>
                  <span>{currentAd.title}</span>
                </p>
                <button type="button" className="learn-more" onClick={learnMore}>
                  Learn more
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M5 11 11 5M6 5h5v5" />
                  </svg>
                </button>
              </div>
              <div
                className="ad-progress"
                style={{ transform: `scaleX(${adProgress})` }}
                aria-hidden="true"
              />
            </div>
          )}

          {!started && (
            <button type="button" className="play" onClick={() => void start()}>
              <span className="play-icon">
                <PlayIcon />
              </span>
              Play
            </button>
          )}
          {finished && <p className="finished">Thanks for watching</p>}
        </div>

        <aside className="panel">
          <section>
            <h2>Pretend you are watching from</h2>
            <label>
              Country
              <select
                value={country}
                disabled={started}
                onChange={(event) => setCountry(event.target.value)}
              >
                {Object.entries(COUNTRY_LABELS).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Device
              <select
                value={device}
                disabled={started}
                onChange={(event) => setDevice(event.target.value)}
              >
                {Object.entries(DEVICE_LABELS).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section>
            <label className="switch">
              <input
                type="checkbox"
                role="switch"
                checked={consent}
                onChange={(event) => void changeConsent(event.target.checked)}
              />
              Use what I watch to choose ads
            </label>
            <div className="data-actions">
              <button type="button" onClick={() => void downloadData()}>
                Download my data
              </button>
              <button type="button" onClick={() => void deleteData()}>
                Delete my data
              </button>
            </div>
          </section>

          <section className="log-section">
            <h2>What the player reports</h2>
            <ol className="log" aria-live="polite">
              {log.length === 0 && <li className="quiet">Press play to begin.</li>}
              {log.map((line) => (
                <li key={line.id}>
                  <time>{line.time}</time> {line.text}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </main>
  );
};

/** A poster that starts a silent preview of the episode when it is pointed at or focused. */
const Poster = ({ show, onOpen }: { show: Show; onOpen: () => void }) => {
  const timer = useRef(0);
  const [preview, setPreview] = useState(false);
  const [ready, setReady] = useState(false);

  const begin = (): void => {
    if (still()) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPreview(true), 450);
  };
  const end = (): void => {
    window.clearTimeout(timer.current);
    setPreview(false);
    setReady(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <li>
      <button
        type="button"
        className="poster"
        onClick={onOpen}
        onPointerEnter={begin}
        onPointerLeave={end}
        onFocus={begin}
        onBlur={end}
      >
        <span className="art" style={{ viewTransitionName: artName(show) }}>
          <img src={show.posterUrl} alt="" />
          {preview && (
            <video
              src={show.videoUrl}
              muted
              autoPlay
              loop
              playsInline
              aria-hidden="true"
              data-ready={ready || undefined}
              onPlaying={() => setReady(true)}
            />
          )}
        </span>
        <strong>{show.title}</strong>
        <span className="quiet">{show.genre}</span>
      </button>
    </li>
  );
};

const App = () => {
  const [shows, setShows] = useState<Show[] | null>(null);
  const [selected, setSelected] = useState<Show | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/player/catalogue')
      .then((response) => response.json() as Promise<{ data: Show[] }>)
      .then(({ data }) => setShows(data))
      .catch(() => setError('The catalogue could not be loaded.'));
  }, []);

  /** Opens or leaves a show; where the browser can, the poster grows into the player. */
  const open = (show: Show | null): void => {
    const change = (): void => {
      flushSync(() => setSelected(show));
      window.scrollTo(0, 0);
    };
    if (!document.startViewTransition || still()) return change();
    document.startViewTransition(change);
  };

  const featured = shows?.[0];

  return (
    <>
      <header className="site-header">
        <button type="button" className="logo" onClick={() => open(null)}>
          <span className="logo-mark" aria-hidden="true" />
          Northlight
        </button>
        <span className="quiet">Demo streaming site. All shows and ads are fictional.</span>
      </header>

      {selected ? (
        <Watch key={selected.id} show={selected} onBack={() => open(null)} />
      ) : (
        <main className="catalogue">
          {featured && (
            <section className="hero" aria-labelledby="featured-title">
              <img src={featured.posterUrl} alt="" />
              <div className="hero-copy">
                <p className="eyebrow">Featured · {featured.genre}</p>
                <h1 id="featured-title">{featured.title}</h1>
                <p>Episode 1 is streaming now, with ads before, during and after.</p>
                <button type="button" className="hero-play" onClick={() => open(featured)}>
                  <PlayIcon />
                  Watch now
                </button>
              </div>
            </section>
          )}

          <h2>All shows</h2>
          {error && <p role="alert">{error}</p>}
          {shows?.length === 0 && (
            <p className="quiet">No episodes yet. Run the demo data seed to create them.</p>
          )}
          <ul className="shows">
            {shows?.map((show) => (
              <Poster key={show.id} show={show} onOpen={() => open(show)} />
            ))}
          </ul>
        </main>
      )}
    </>
  );
};

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
