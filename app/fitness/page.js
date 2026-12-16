'use client';

import { useEffect, useState, useCallback } from 'react';
import BottomNav from '../components/BottomNav';
import { LIFT_PLANS, KICK_PLANS, KNEE_NOTE, phaseFor } from '@/lib/fitnessPlans';
import './fitness.css';

function localDay() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}


function MonthTracker({ history, today: todayStr, onAdd, onDelete }) {
  const [selected, setSelected] = useState(null);
  const today = new Date();
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const byDay = {};
  history.forEach((w) => { (byDay[w.day] = byDay[w.day] || []).push(w.type); });
  const entries = selected ? history.filter((w) => w.day === selected) : [];
  const first = new Date(cursor.y, cursor.m, 1);
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => `${cursor.y}-${pad(cursor.m + 1)}-${pad(d)}`;
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  let lift = 0, kick = 0, trained = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const t = byDay[key(d)] || [];
    if (t.length) trained++;
    lift += t.filter((x) => x === 'lift').length;
    kick += t.filter((x) => x === 'kick').length;
  }
  const isToday = (d) => d && cursor.y === today.getFullYear() && cursor.m === today.getMonth() && d === today.getDate();
  const shift = (n) => setCursor(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  return (
    <div className="fit-card card">
      <div className="fit-cal-nav">
        <button className="icon-btn" onClick={() => shift(-1)}>‹</button>
        <b>{first.toLocaleDateString([], { month: 'long', year: 'numeric' })}</b>
        <button className="icon-btn" onClick={() => shift(1)}>›</button>
      </div>
      <div className="fit-month">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="fit-dow">{d}</div>)}
        {cells.map((d, i) => {
          const t = d ? byDay[key(d)] || [] : [];
          return (
            <div
              key={i}
              role={d ? 'button' : undefined}
              onClick={() => d && key(d) <= todayStr && setSelected(selected === key(d) ? null : key(d))}
              className={`fit-day ${d ? '' : 'empty'} ${t.length ? 'trained' : ''} ${isToday(d) ? 'today' : ''} ${d && key(d) > todayStr ? 'future' : ''} ${d && selected === key(d) ? 'selected' : ''}`}
            >
              {d}
              {t.length > 0 && (
                <div className="fit-dots">
                  {t.includes('lift') && <i className="fit-dot-lift" />}
                  {t.includes('kick') && <i className="fit-dot-kick" />}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {selected && (
        <div className="fit-daypanel">
          <b>{new Date(selected + 'T12:00:00').toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</b>
          {entries.length === 0 && <div className="fit-dim fit-small">Nothing logged. Add what you did:</div>}
          {entries.map((w) => (
            <div className="fit-meal" key={w.id}>
              <div><span className={`fit-badge ${w.type}`}>{w.type === 'lift' ? 'Workout' : 'Kickboxing'}</span> {w.plan_name}</div>
              <button className="icon-btn" title="Remove" onClick={() => onDelete(w.id)}>×</button>
            </div>
          ))}
          <div className="fit-row-btns">
            <button className="fit-secondary" onClick={() => onAdd(selected, 'lift')}>+ Workout</button>
            <button className="fit-secondary" onClick={() => onAdd(selected, 'kick')}>+ Kickboxing</button>
          </div>
        </div>
      )}
      <div className="fit-dim fit-small">
        <b>{trained}</b> days trained this month · <span className="fit-lift-txt">{lift} lifting</span> · <span className="fit-kick-txt">{kick} kickboxing</span>
      </div>
    </div>
  );
}

export default function FitnessPage() {
  const day = localDay();
  const [data, setData] = useState(null);
  const [checked, setChecked] = useState({});
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  const [saveErr, setSaveErr] = useState('');

  const load = useCallback(async () => {
    const d = await fetch(`/api/fitness?day=${day}&t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json());
    if (!d.error) setData(d);
  }, [day]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const f = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [load]);

  // Reset exercise checks whenever the session type/plan changes.
  const planKey = data?.next?.plan?.key;
  useEffect(() => { setChecked({}); setNotes(''); }, [planKey]);

  if (!data) {
    return (
      <div className="page">
        <div className="header"><div><h1>Fitness</h1></div></div>
        <div className="empty-hint">Loading…</div>
        <BottomNav />
      </div>
    );
  }

  const { next, workouts, history } = data;
  const phase = phaseFor(next.loop);
  const isLift = next.type === 'lift';
  const doneCount = Object.values(checked).filter(Boolean).length;
  const plan = next.plan;

  async function completeSession() {
    setBusy(true);
    await fetch('/api/fitness/workout', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, notes: notes.trim() || null }),
    });
    await load();
    setBusy(false);
  }

  async function addPast(d, type) {
    setSaveErr('');
    try {
      const res = await fetch('/api/fitness/workout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ day: d, type }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setSaveErr(`Couldn't save (${res.status})${j.error ? `: ${j.error}` : ''}`);
        return;
      }
      await load();
    } catch (e) {
      setSaveErr("Couldn't reach the server to save.");
    }
  }

  async function undoWorkout(id) {
    await fetch(`/api/fitness/workout/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div className="page fit-page">
      <div className="header">
        <div>
          <h1>Fitness</h1>
          <div className="date">{next.liftDone} lifts · {next.kickDone} kickboxing sessions logged</div>
        </div>
      </div>

      {/* Up next */}
      <div className="section">
        <div className="section-title">Up next</div>
        <div className="card fit-card">
          <div className="fit-next-head">
            <span className={`fit-badge ${isLift ? 'lift' : 'kick'}`}>{isLift ? 'Lifting' : 'Kickboxing'}</span>
            <span className="fit-dim">
              {isLift ? `Plan ${plan.key} of 5 · Loop ${next.loop} · ${phase.name}` : `Bag session ${plan.key}`}
            </span>
          </div>
          <div className="fit-plan-name">{plan.name}</div>
          <div className="fit-dim">{plan.focus}</div>

          {isLift ? (
            <>
              <div className="fit-tip">{phase.tip}</div>
              <div className="fit-list">
                {plan.exercises.map((ex, i) => (
                  <label key={ex.name} className={`fit-ex ${checked[i] ? 'done' : ''}`}>
                    <input type="checkbox" checked={!!checked[i]} onChange={() => setChecked((c) => ({ ...c, [i]: !c[i] }))} />
                    <span>
                      <b>{ex.name}</b>
                      <span className="fit-dim"> · {ex.sets} × {ex.reps}</span>
                      {ex.note && <span className="fit-note">{ex.note}</span>}
                    </span>
                  </label>
                ))}
              </div>
              <div className="fit-dim fit-progress">{doneCount}/{plan.exercises.length} exercises done</div>
            </>
          ) : (
            <div className="fit-list">
              {plan.rounds.map((r, i) => (
                <label key={i} className={`fit-ex ${checked[i] ? 'done' : ''}`}>
                  <input type="checkbox" checked={!!checked[i]} onChange={() => setChecked((c) => ({ ...c, [i]: !c[i] }))} />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          )}

          <input
            type="text" className="fit-input" placeholder="Notes (weights used, how the knee felt)"
            value={notes} onChange={(e) => setNotes(e.target.value)}
          />
          <button className="fit-primary" onClick={completeSession} disabled={busy}>
            {busy ? 'Saving…' : `✓ Complete ${isLift ? 'lifting' : 'kickboxing'} session`}
          </button>
          <div className="fit-knee">{KNEE_NOTE}</div>
        </div>
      </div>

      <div className="section">
        <div className="section-title">Monthly tracker</div>
        <div className="fit-dim fit-small" style={{ marginBottom: 6 }}>Tap a day to add a workout or kickboxing session you missed.</div>
        {saveErr && <div className="fit-warn">{saveErr}</div>}
        <MonthTracker history={history} today={day} onAdd={addPast} onDelete={undoWorkout} />
      </div>

      {/* History */}
      <div className="section">
        <div className="section-title">Recent sessions</div>
        <div className="card fit-card">
          {workouts.length === 0 && <div className="empty-hint">No sessions yet. Your first one is up top.</div>}
          {workouts.map((w) => (
            <div className="fit-meal" key={w.id}>
              <div>
                <div>
                  <span className={`fit-badge ${w.type}`}>{w.type === 'lift' ? 'Lift' : 'Kick'}</span>{' '}
                  {w.plan_name}
                </div>
                <div className="fit-dim fit-small">{w.day}{w.notes ? ` · ${w.notes}` : ''}</div>
              </div>
              {w.id === workouts[0].id && <button className="icon-btn" title="Undo" onClick={() => undoWorkout(w.id)}>↩</button>}
            </div>
          ))}
        </div>
      </div>

      {/* Plan library */}
      <div className="section">
        <button className="add-toggle" onClick={() => setShowPlans((s) => !s)}>
          {showPlans ? 'Hide' : 'View'} all plans &amp; progression
        </button>
        {showPlans && (
          <div className="card fit-card">
            <div className="fit-plan-name">Progression (each loop of 5 lifts)</div>
            {['Foundation', 'Add reps', 'Add load', 'Add a set'].map((n, i) => (
              <div key={n} className="fit-dim fit-small"><b>Loop {i + 1}, {n}.</b> {phaseFor(i + 1).tip}</div>
            ))}
            <div className="fit-dim fit-small">After loop 4 it repeats with the heavier weights as your new starting point.</div>
            <div className="fit-plan-name">Lifting plans</div>
            {LIFT_PLANS.map((p) => (
              <div key={p.key} className="fit-small"><b>{p.key} · {p.name}</b><span className="fit-dim"> ({p.focus})</span></div>
            ))}
            <div className="fit-plan-name">Kickboxing sessions</div>
            {KICK_PLANS.map((p) => (
              <div key={p.key} className="fit-small"><b>{p.key} · {p.name}</b><span className="fit-dim"> ({p.focus})</span></div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
