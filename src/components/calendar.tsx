'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from 'react';
import { setDayMark } from '@/app/actions/calendar';
import { leaveProfile } from '@/app/actions/profiles';
import { EMPTY_DAY, hasNotes, medsForDay, type DayRecord, type Medication } from '@/lib/calendar-types';
import { localDateKey, longDate, monthGrid, monthTitle, shiftMonth, WEEKDAYS } from '@/lib/dates';
import { MONTH_DESCRIPTIONS, MONTH_MOTIVATIONS } from '@/lib/month-copy';
import { runAction } from '@/lib/run-action';
import { Avatar } from './avatar';
import { Brand } from './brand';
import { DayModal } from './day-modal';
import { ImportBackup } from './import-backup';
import { MedicationCard } from './medication-card';
import { Modal } from './modal';
import { useToast } from './toast';
import { useNow } from './use-now';

const GUIDE_KEY = 'calmavital_guia_vista';
const DOUBLE_TAP_MS = 300;

type Props = {
  month: string;
  days: Record<string, DayRecord>;
  medications: Medication[];
  profile: { name: string; avatar: string; color: string; exerciseGoal: number | null; healthNotes: string };
};

function guideSeen() {
  try {
    return localStorage.getItem(GUIDE_KEY) !== null;
  } catch {
    return true;
  }
}
const noSubscription = () => () => {};

export function Calendar({ month, days, medications, profile }: Props) {
  const router = useRouter();
  const toast = useToast();
  const now = useNow();
  const today = now ? localDateKey(now) : null;
  const [openDate, setOpenDate] = useState<string | null>(null);
  const seen = useSyncExternalStore(noSubscription, guideSeen, () => true);
  const [guide, setGuide] = useState<boolean | null>(null);
  const [, startTransition] = useTransition();
  const [marks, setMark] = useOptimistic(
    {} as Record<string, boolean>,
    (state, change: { date: string; markedX: boolean }) => ({ ...state, [change.date]: change.markedX }),
  );

  // Si el dispositivo cambia de mes con la página abierta, el calendario avanza solo.
  const todayMonth = today?.slice(0, 7);
  const lastMonth = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!todayMonth) return;
    if (lastMonth.current && lastMonth.current !== todayMonth) {
      router.push(`/calendario?mes=${todayMonth}`);
      toast(`El calendario avanzó a ${monthTitle(todayMonth)}`);
    }
    lastMonth.current = todayMonth;
  }, [todayMonth, router, toast]);

  const dayOf = (date: string): DayRecord => {
    const day = days[date] ?? EMPTY_DAY;
    return date in marks ? { ...day, markedX: marks[date] } : day;
  };

  function toggleX(date: string) {
    const markedX = !dayOf(date).markedX;
    startTransition(async () => {
      setMark({ date, markedX });
      const result = await runAction(() => setDayMark(date, markedX));
      toast(result.error ?? (markedX ? 'Día marcado con X' : 'Marca X quitada'));
    });
  }

  function closeGuide() {
    try {
      localStorage.setItem(GUIDE_KEY, '1');
    } catch {}
    setGuide(false);
  }

  const title = monthTitle(month);
  const monthIndex = Number(month.slice(5)) - 1;
  const grid = monthGrid(month);
  const own = grid.filter((d) => d.startsWith(month)).map(dayOf);
  const goal = profile.exerciseGoal;
  const stats = [
    { label: 'Días con "X"', value: own.filter((d) => d.markedX).length },
    { label: 'Min. ejercicio', value: own.reduce((sum, d) => sum + d.exerciseMins, 0) },
    { label: 'Tomas marcadas', value: own.reduce((sum, d) => sum + d.medsTaken.length, 0) },
    { label: 'Días con notas', value: own.filter(hasNotes).length },
  ];

  return (
    <>
      <header className="topbar">
        <Brand />
        <div className="user-controls">
          <Link className="user-pill" href="/perfil" aria-label={`Editar perfil de ${profile.name}`} style={{ textDecoration: 'none' }}>
            <Avatar avatar={profile.avatar} color={profile.color} />
            <strong>{profile.name}</strong>
          </Link>
          <form action={leaveProfile}>
            <button className="btn btn-sky" type="submit">Cambiar perfil</button>
          </form>
          <a className="btn btn-beige" href="/api/exportar" download>Exportar</a>
          <ImportBackup label="Importar" />
        </div>
      </header>

      <main className="app-container">
        <section className="calendar-card" aria-label="Calendario mensual">
          <div className="cal-header">
            <div className="month-hero">
              <span className="month-badge">Vista general mensual</span>
              <h1 className="month-title">{title}</h1>
              <p className="month-desc">{MONTH_DESCRIPTIONS[monthIndex]}</p>
              <div className="month-motivation">{MONTH_MOTIVATIONS[monthIndex]}</div>
              <div className="gesture-banner" role="note">
                <span><strong>1 toque:</strong> abrir el registro · <strong>Doble toque:</strong> marcar o quitar la &quot;X&quot;</span>
                <button className="btn btn-sky" type="button" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => setGuide(true)}>Ver guía</button>
              </div>
            </div>
            <div>
              <nav className="month-nav" aria-label="Cambiar de mes">
                <Link className="btn btn-beige" href={`/calendario?mes=${shiftMonth(month, -1)}`}>← Anterior</Link>
                <Link className="btn btn-sky" href={todayMonth ? `/calendario?mes=${todayMonth}` : '/calendario'}>Hoy</Link>
                <Link className="btn btn-primary" href={`/calendario?mes=${shiftMonth(month, 1)}`}>Siguiente →</Link>
                <button className="btn btn-beige" type="button" onClick={() => window.print()}>📄 PDF</button>
              </nav>
              {now && (
                <div className="auto-sync-status">
                  <span className="dot-live" aria-hidden="true" />
                  <span>Hora local · {now.toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              )}
            </div>
          </div>

          <div className="weekdays-grid" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <div className="weekday-cell" key={w}>
                <span className="weekday-full">{w}</span>
                <span className="weekday-initial">{w[0]}</span>
              </div>
            ))}
          </div>
          <div className="days-grid">
            {grid.map((date) => (
              <DayCell
                key={date}
                date={date}
                day={dayOf(date)}
                medications={medications}
                otherMonth={!date.startsWith(month)}
                isToday={date === today}
                onOpen={() => setOpenDate(date)}
                onToggle={() => toggleX(date)}
              />
            ))}
          </div>
        </section>

        <aside className="sidebar">
          <MedicationCard medications={medications.filter((m) => !m.archivedOn)} healthNotes={profile.healthNotes} />
          <section className="side-card">
            <h2>✨ Resumen del mes</h2>
            <p className="side-desc">Progreso en {title}.</p>
            <div className="stats-grid">
              {stats.map((s) => (
                <div className="stat-box" key={s.label}>
                  <div className="stat-num">{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>
            {goal && (
              <p className="health-note">
                Meta de {goal} min al día: <strong>cumplida {own.filter((d) => d.exerciseMins >= goal).length} de {own.length} días</strong>
              </p>
            )}
          </section>
        </aside>
      </main>

      {openDate && (
        <DayModal
          key={openDate}
          date={openDate}
          day={dayOf(openDate)}
          medications={medsForDay(medications, openDate, dayOf(openDate))}
          exerciseGoal={goal}
          onClose={() => setOpenDate(null)}
        />
      )}

      {(guide ?? !seen) && (
        <Modal small title="Cómo usar el calendario" onClose={closeGuide}>
          <div className="section-block">
            <p>Con <strong>un toque</strong> en un día abres su registro. Con <strong>doble toque</strong> pones o quitas la <strong>&quot;X&quot;</strong> de día cumplido.</p>
            <p className="hint">Con teclado: Enter abre el registro y la tecla X marca el día.</p>
          </div>
          <button className="btn btn-primary" type="button" onClick={closeGuide}>Entendido</button>
        </Modal>
      )}
    </>
  );
}

function DayCell({ date, day, medications, otherMonth, isToday, onOpen, onToggle }: {
  date: string;
  day: DayRecord;
  medications: Medication[];
  otherMonth: boolean;
  isToday: boolean;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const total = medsForDay(medications, date, day).length;
  const taken = day.medsTaken.length;
  const label = [
    longDate(date),
    isToday && 'hoy',
    day.markedX && 'cumplido',
    total > 0 && `${taken} de ${total} medicamentos`,
    day.exerciseMins > 0 && `${day.exerciseMins} minutos de ejercicio`,
    hasNotes(day) && 'con notas',
  ].filter(Boolean).join(', ');

  function onClick(e: React.MouseEvent) {
    // detail === 0: activado con teclado o lector de pantalla, sin esperar un segundo toque.
    if (e.detail === 0) return onOpen();
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = undefined;
      return onToggle();
    }
    timer.current = setTimeout(() => {
      timer.current = undefined;
      onOpen();
    }, DOUBLE_TAP_MS);
  }

  return (
    <button
      type="button"
      className={['day-cell', otherMonth && 'other-month', isToday && 'is-today', day.markedX && 'completed-day'].filter(Boolean).join(' ')}
      aria-label={label}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key.toLowerCase() === 'x' && !e.ctrlKey && !e.metaKey && !e.repeat) onToggle();
      }}
    >
      {day.markedX && <span className="day-x-mark">✕</span>}
      <span className="day-number">
        {Number(date.slice(8))}
        {isToday && <span className="today-tag">Hoy</span>}
      </span>
      <span className="day-indicators">
        {total > 0 && <span className={`mini-chip chip-meds ${taken === total ? 'all-taken' : ''}`}>💊 {taken}/{total}</span>}
        {day.exerciseMins > 0 ? (
          <span className="mini-chip chip-extra">🏃 {day.exerciseMins}m</span>
        ) : (
          hasNotes(day) && <span className="mini-chip chip-extra">📝</span>
        )}
      </span>
    </button>
  );
}
