'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import BottomNav from '../components/BottomNav';
import { LIFT_PLANS, KICK_PLANS, KNEE_NOTE, phaseFor } from '@/lib/fitnessPlans';
import './fitness.css';

function localDay() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}

// Shrink a photo before upload so it fits the serverless body limit.
function resizeImage(file, max = 1024) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = reject;
    img.src = url;
  });
}

function Weight({ weights, goal }) {
  if (!weights.length) return <div className="empty-hint">No weigh-ins yet.</div>;
  const vals = weights.map((w) => w.lbs);
  const lo = Math.min(...vals, goal) - 2;
  const hi = Math.max(...vals, goal) + 2;
  const W = 300, H = 80;
  const x = (i) => (weights.length === 1 ? W / 2 : (i / (weights.length - 1)) * W);
  const y = (v) => H - ((v - lo) / (hi - lo)) * H;
  const pts = weights.map((w, i) => `${x(i)},${y(w.lbs)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="fit-spark" role="img" aria-label="Weight trend">
      <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} className="fit-goal-line" />
      <polyline points={pts} className="fit-line" />
      {weights.map((w, i) => <circle key={w.day} cx={x(i)} cy={y(w.lbs)} r="3" className="fit-dot" />)}
    </svg>
  );
}

export default function FitnessPage() {
  const day = localDay();
  const [data, setData] = useState(null);
  const [checked, setChecked] = useState({});
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const [mealName, setMealName] = useState('');
  const [mealCal, setMealCal] = useState('');
  const [mealPro, setMealPro] = useState('');
  const [review, setReview] = useState(null); // AI estimate under review
  const [aiMsg, setAiMsg] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const fileRef = useRef(null);

  const [weightIn, setWeightIn] = useState('');
  const [editGoals, setEditGoals] = useState(false);
  const [goals, setGoals] = useState({});
  const [showPlans, setShowPlans] = useState(false);

  const load = useCallback(async () => {
    const d = await fetch(`/api/fitness?day=${day}`).then((r) => r.json());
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

  const { settings, meals, next, workouts, weights, week } = data;
  const total = meals.reduce((a, m) => ({
    cal: a.cal + m.calories, p: a.p + m.protein, c: a.c + m.carbs, f: a.f + m.fat,
  }), { cal: 0, p: 0, c: 0, f: 0 });
  const pct = Math.min(100, Math.round((total.cal / settings.calorie_goal) * 100));
  const left = settings.calorie_goal - total.cal;
  const latest = weights.length ? weights[weights.length - 1].lbs : null;
  const phase = phaseFor(next.loop);
  const isLift = next.type === 'lift';
  const doneCount = Object.values(checked).filter(Boolean).length;

  async function completeSession() {
    setBusy(true);
    await fetch('/api/fitness/workout', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, notes: notes.trim() || null }),
    });
    await load();
    setBusy(false);
  }

  async function undoWorkout(id) {
    await fetch(`/api/fitness/workout/${id}`, { method: 'DELETE' });
    load();
  }

  async function addManual(e) {
    e.preventDefault();
    if (!mealName.trim()) return;
    await fetch('/api/fitness/meals', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, source: 'manual', items: [{ name: mealName, calories: mealCal, protein: mealPro }] }),
    });
    setMealName(''); setMealCal(''); setMealPro('');
    load();
  }

  async function deleteMeal(id) {
    await fetch(`/api/fitness/meals/${id}`, { method: 'DELETE' });
    load();
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAnalyzing(true); setAiMsg(''); setReview(null);
    try {
      const image = await resizeImage(file);
      const res = await fetch('/api/fitness/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image }),
      });
      const j = await res.json();
      if (!res.ok) setAiMsg(j.error || 'Could not analyze that photo.');
      else if (!j.items.length) setAiMsg('I could not spot any food in that photo. Try a closer shot, or enter it manually.');
      else setReview(j.items);
    } catch (err) {
      setAiMsg('Could not read that photo. Try again or enter it manually.');
    }
    setAnalyzing(false);
  }

  function editReview(i, field, value) {
    setReview((prev) => prev.map((it, idx) => (idx === i ? { ...it, [field]: value } : it)));
  }

  async function saveReview() {
    await fetch('/api/fitness/meals', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, source: 'photo', items: review }),
    });
    setReview(null);
    load();
  }

  async function saveWeight(e) {
    e.preventDefault();
    if (!weightIn) return;
    await fetch('/api/fitness/weight', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, lbs: weightIn }),
    });
    setWeightIn('');
    load();
  }

  async function saveGoals(e) {
    e.preventDefault();
    await fetch('/api/fitness/settings', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goals),
    });
    setEditGoals(false);
    load();
  }

  const plan = next.plan;

  return (
    <div className="page fit-page">
      <div className="header">
        <div>
          <h1>Fitness</h1>
          <div className="date">
            {latest ? `${latest} lb` : '— lb'} → {settings.goal_weight} lb goal
          </div>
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

      {/* Calories */}
      <div className="section">
        <div className="section-title">Today's calories</div>
        <div className="card fit-card">
          <div className="fit-cal-top">
            <div><span className="fit-big">{total.cal}</span> <span className="fit-dim">/ {settings.calorie_goal} kcal</span></div>
            <div className={left > 0 ? 'fit-dim' : 'fit-good'}>{left > 0 ? `${left} to go` : 'Goal hit'}</div>
          </div>
          <div className="fit-bar"><div className="fit-bar-fill" style={{ width: `${pct}%` }} /></div>
          <div className="fit-macros">
            <span>Protein <b>{Math.round(total.p)}</b>/{settings.protein_goal} g</span>
            <span>Carbs <b>{Math.round(total.c)}</b> g</span>
            <span>Fat <b>{Math.round(total.f)}</b> g</span>
          </div>

          <div className="fit-photo-row">
            <button className="fit-secondary" onClick={() => fileRef.current?.click()} disabled={analyzing}>
              {analyzing ? 'Analyzing photo…' : '📷 Log meal from photo'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
          </div>
          {aiMsg && <div className="fit-warn">{aiMsg}</div>}
          {!data.aiEnabled && <div className="fit-dim fit-small">Photo estimates need an AI key set up on the server.</div>}

          {review && (
            <div className="fit-review">
              <div className="fit-dim">AI estimate. Edit anything that looks off, then save.</div>
              {review.map((it, i) => (
                <div className="fit-review-row" key={i}>
                  <input className="fit-input name" value={it.name} onChange={(e) => editReview(i, 'name', e.target.value)} />
                  <label>kcal<input className="fit-input num" inputMode="numeric" value={it.calories} onChange={(e) => editReview(i, 'calories', e.target.value)} /></label>
                  <label>P<input className="fit-input num" inputMode="numeric" value={it.protein} onChange={(e) => editReview(i, 'protein', e.target.value)} /></label>
                  <label>C<input className="fit-input num" inputMode="numeric" value={it.carbs} onChange={(e) => editReview(i, 'carbs', e.target.value)} /></label>
                  <label>F<input className="fit-input num" inputMode="numeric" value={it.fat} onChange={(e) => editReview(i, 'fat', e.target.value)} /></label>
                  <button className="icon-btn" onClick={() => setReview((p) => p.filter((_, x) => x !== i))}>×</button>
                </div>
              ))}
              <div className="fit-row-btns">
                <button className="fit-primary" onClick={saveReview} disabled={!review.length}>Save meal</button>
                <button className="fit-secondary" onClick={() => setReview(null)}>Discard</button>
              </div>
            </div>
          )}

          <form className="fit-manual" onSubmit={addManual}>
            <input className="fit-input name" placeholder="Add food (e.g. 3 eggs + toast)" value={mealName} onChange={(e) => setMealName(e.target.value)} />
            <input className="fit-input num" placeholder="kcal" inputMode="numeric" value={mealCal} onChange={(e) => setMealCal(e.target.value)} />
            <input className="fit-input num" placeholder="P g" inputMode="numeric" value={mealPro} onChange={(e) => setMealPro(e.target.value)} />
            <button type="submit" className="fit-secondary">Add</button>
          </form>

          {meals.map((m) => (
            <div className="fit-meal" key={m.id}>
              <div>
                <div>{m.name}{m.source === 'photo' && <span className="fit-tag">photo</span>}</div>
                <div className="fit-dim fit-small">{m.calories} kcal · P {Math.round(m.protein)} · C {Math.round(m.carbs)} · F {Math.round(m.fat)}</div>
              </div>
              <button className="icon-btn" onClick={() => deleteMeal(m.id)}>×</button>
            </div>
          ))}
          {meals.length === 0 && <div className="empty-hint">Nothing logged today.</div>}

          {week.length > 1 && (
            <div className="fit-dim fit-small">
              7-day average: {Math.round(week.reduce((a, d) => a + d.calories, 0) / week.length)} kcal on logged days
            </div>
          )}

          {!editGoals ? (
            <button className="fit-link" onClick={() => { setGoals(settings); setEditGoals(true); }}>Edit goals</button>
          ) : (
            <form className="fit-goals" onSubmit={saveGoals}>
              <label>Calories<input className="fit-input num" inputMode="numeric" value={goals.calorie_goal} onChange={(e) => setGoals({ ...goals, calorie_goal: e.target.value })} /></label>
              <label>Protein g<input className="fit-input num" inputMode="numeric" value={goals.protein_goal} onChange={(e) => setGoals({ ...goals, protein_goal: e.target.value })} /></label>
              <label>Goal lb<input className="fit-input num" inputMode="decimal" value={goals.goal_weight} onChange={(e) => setGoals({ ...goals, goal_weight: e.target.value })} /></label>
              <button className="fit-secondary" type="submit">Save</button>
            </form>
          )}
        </div>
      </div>

      {/* Weight */}
      <div className="section">
        <div className="section-title">Body weight</div>
        <div className="card fit-card">
          <Weight weights={weights} goal={settings.goal_weight} />
          <div className="fit-dim fit-small">Dashed line = {settings.goal_weight} lb goal. Aim for about 0.5 lb gain per week; if it stalls two weeks, add ~150 kcal.</div>
          <form className="fit-manual" onSubmit={saveWeight}>
            <input className="fit-input num wide" placeholder="Today's weight (lb)" inputMode="decimal" value={weightIn} onChange={(e) => setWeightIn(e.target.value)} />
            <button type="submit" className="fit-secondary">Log</button>
          </form>
        </div>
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
