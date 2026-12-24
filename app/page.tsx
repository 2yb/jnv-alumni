'use client';
import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Entry, enqueue, flush, pending } from '../lib/queue';

type View = 'form' | 'sending' | 'done' | 'waiting' | 'full';
const YEAR = new Date().getFullYear();

function Field({ name, label, required = true, ...rest }:
  { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span>{label}</span>
      <input name={name} required={required} maxLength={120} {...rest} />
    </label>
  );
}

export default function Page() {
  const [view, setView] = useState<View>('form');
  const [retry, setRetry] = useState(0);
  const [who, setWho] = useState({ id: '', year: '' });
  const [error, setError] = useState('');
  const [left, setLeft] = useState(0);
  const [formKey, setFormKey] = useState(0);

  // Send anything saved earlier, on opening and when the network returns
  useEffect(() => {
    const sync = () => flush().then(() => setLeft(pending().length));
    sync();
    window.addEventListener('online', sync);
    return () => window.removeEventListener('online', sync);
  }, []);

  async function sync(id: string) {
    setView('sending'); setRetry(0);
    let result = (await flush(setRetry))[id];
    // a flush that was already ending may have missed this entry
    if (!result && pending().some(e => e.id === id)) result = (await flush(setRetry))[id];
    const stillSaved = pending().some(e => e.id === id);
    setLeft(pending().length);
    if (result === 'rejected') {
      setError('Please check your name, year and mobile number, then sign again.');
      setView('form');
    } else if (result === 'full') setView('full');
    else if (stillSaved) setView('waiting');
    else {
      setView('done');
      confetti({ particleCount: 140, spread: 80, origin: { y: 0.7 },
        colors: ['#ffb422', '#ff6f61', '#ffffff'], disableForReducedMotion: true });
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const year = Number(data.year);
    if (!data.name.trim()) return setError('Write your name.');
    if (!(year >= 1992 && year <= YEAR)) return setError(`Write a pass-out year from 1992 to ${YEAR}.`);
    if (!/^[6-9]\d{9}$/.test(data.mobile)) return setError('Write your 10-digit mobile number, without +91.');
    setError('');
    const entry = { ...data, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` } as Entry;
    enqueue(entry); // saved on the phone before any network call
    setWho({ id: entry.id, year: data.year });
    sync(entry.id);
  }

  function another() {
    setFormKey(k => k + 1); setView('form'); window.scrollTo(0, 0);
  }

  return (
    <MotionConfig reducedMotion="user">
      <header>
        <motion.div className="seal" initial={{ scale: 0.4, rotate: -90, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', duration: 1.2 }}>
          <img src="/jnv-logo.jpg" alt="Navodaya Vidyalaya Samiti emblem" />
        </motion.div>
        <h1>Welcome home, Navodayan!</h1>
        <p>JNV West Champaran Alumni Meet<br />आपका स्वागत है</p>
      </header>

      <main>
        {/* The form stays mounted so typed answers survive a rejected entry */}
        <form key={formKey} onSubmit={submit} noValidate hidden={view !== 'form'}>
          <p className="lead">Your teachers would love to know where life took you.</p>
          <Field name="name" label="Your name · नाम" autoComplete="name" />
          <Field name="year" label="Pass-out year · बैच" inputMode="numeric" maxLength={4} placeholder="e.g. 2005" />
          <Field name="mobile" label="Mobile · मोबाइल" inputMode="numeric" autoComplete="tel-national" maxLength={10} />
          <Field name="profession" label="Profession · पेशा" placeholder="Write what you do" />
          <Field name="city" label="Current place · वर्तमान स्थान" />
          <Field name="father" label="Father’s name · पिता का नाम" />
          <details>
            <summary>Add email and address (optional)</summary>
            <Field name="email" label="Email" type="email" required={false} />
            <Field name="address" label="Address · पता" required={false} />
          </details>
          <label className="field">
            <span>A memory or message · एक याद (optional)</span>
            <textarea name="memory" rows={3} maxLength={500} placeholder="The class you still remember…" />
          </label>
          <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          {error && <p className="error" role="alert">{error}</p>}
          <motion.button whileTap={{ scale: 0.96 }}>Sign the memory book</motion.button>
          <p className="small">Used only for school alumni contact.</p>
          {left > 0 && <p className="small">{left} saved on this phone, waiting to be sent.</p>}
        </form>

        <AnimatePresence mode="wait">
          {view !== 'form' && (
            <motion.section key={view} className="status" role="status"
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {view === 'sending' && <>
                <div className="spinner" />
                <h2>Saving your page…</h2>
                <p>{retry ? `Network is slow. Trying again (${retry} of 3).` : 'Keep this page open.'}</p>
              </>}
              {view === 'done' && <>
                <h2>Welcome back, batch of {who.year}!</h2>
                <p>Your page is in the memory book.</p>
                <button onClick={another}>Fill for another alumnus</button>
              </>}
              {view === 'waiting' && <>
                <h2>Saved on this phone, not sent yet</h2>
                <p>Check your network, then tap Retry. Or open this page again later on the same phone.</p>
                <button onClick={() => sync(who.id)}>Retry now</button>
                <button className="ghost" onClick={another}>Fill for another alumnus</button>
              </>}
              {view === 'full' && <>
                <h2>The online book is full</h2>
                <p>Please write your details in the register at the help desk.</p>
              </>}
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
