import { useState } from 'react';
import { api } from '../../shared/api';
import { useApp } from '../stores/app';

const MAX_ALERT_CHARACTERS = 1000;

export function AlertComposer() {
  const live = useApp((s) => s.live);
  const toast = useApp((s) => s.toast);
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState(live?.alert?.text ?? '');
  const [style, setStyle] = useState(live?.alert?.style ?? 'notice');
  const [busy, setBusy] = useState(false);
  const count = Array.from(message).length;
  const tooLong = count > MAX_ALERT_CHARACTERS;

  const publish = async (clear = false) => {
    setBusy(true);
    try {
      await api.live.alert(clear ? null : message, style);
      toast(clear ? 'Alert hidden' : live?.blackout ? 'Alert ready · restore output to show it' : 'Alert is live', 'success');
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="alert-composer" aria-label="Audience alert">
      <div className="alert-composer-head">
        <button className="btn sm ghost" aria-expanded={expanded} aria-controls="alert-composer-body" onClick={() => setExpanded(!expanded)}>
          {expanded ? '▾' : '▸'} Audience alert
        </button>
        {live?.alert && <span className={`chip ${live.blackout ? '' : 'live'}`}>{live.blackout ? 'Hidden by blackout' : 'Live'}</span>}
        <span className="pp-foot-spacer" />
        {live?.alert && <button className="btn sm" disabled={busy} onClick={() => void publish(true)}>Hide alert</button>}
      </div>
      <div id="alert-composer-body" hidden={!expanded}>
        <label className="field-label" htmlFor="audience-alert-message">Message</label>
        <textarea
          id="audience-alert-message"
          className="textarea"
          rows={3}
          placeholder="e.g. Parents of child 24, please come to the nursery."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-describedby="audience-alert-hint audience-alert-count"
          aria-invalid={tooLong}
        />
        <div className="alert-composer-meta">
          <span id="audience-alert-hint" className="field-hint">Top of screen · slow left-to-right scroll</span>
          <span id="audience-alert-count" className={`alert-composer-count mono${tooLong ? ' over-limit' : ''}`}>{count.toLocaleString()} / 1,000</span>
        </div>
        {tooLong && <p className="alert-composer-error" role="alert">Shorten the message to 1,000 characters before showing it.</p>}
        <div className="alert-composer-actions">
          <label className="field-label" htmlFor="audience-alert-style">Style</label>
          <select id="audience-alert-style" className="select" value={style} onChange={(e) => setStyle(e.target.value)}>
            <option value="notice">Notice</option>
            <option value="urgent">Attention · gentle pulse</option>
          </select>
          <button className="btn sm primary" disabled={busy || !message.trim() || tooLong} onClick={() => void publish()}>
            {busy ? 'Sending…' : live?.alert ? 'Update alert' : 'Show alert'}
          </button>
        </div>
      </div>
    </section>
  );
}
