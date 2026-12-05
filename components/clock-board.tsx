"use client";

import { useEffect, useRef, useState } from "react";

const BANGKOK = "Asia/Bangkok";

const CITIES = [
  { name: "กรุงเทพฯ", zone: BANGKOK },
  { name: "โตเกียว", zone: "Asia/Tokyo" },
  { name: "ลอนดอน", zone: "Europe/London" },
  { name: "นิวยอร์ก", zone: "America/New_York" },
  { name: "ซิดนีย์", zone: "Australia/Sydney" },
  { name: "ดูไบ", zone: "Asia/Dubai" },
];

const timeFormatters = new Map<string, Intl.DateTimeFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function getTimeFormatter(timeZone: string) {
  let formatter = timeFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    timeFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function getDateKeyFormatter(timeZone: string) {
  let formatter = dateFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function pad2(value: number) {
  return value.toString().padStart(2, "0");
}

function clockParts(date: Date, timeZone: string) {
  const parts = getTimeFormatter(timeZone).formatToParts(date);
  const read = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { h: read("hour"), m: read("minute"), s: read("second") };
}

function timeText(date: Date, timeZone: string) {
  const { h, m, s } = clockParts(date, timeZone);
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function dateKey(date: Date, timeZone: string) {
  return getDateKeyFormatter(timeZone).format(date);
}

function dayOffset(date: Date, timeZone: string) {
  const here = Date.parse(`${dateKey(date, BANGKOK)}T00:00:00Z`);
  const there = Date.parse(`${dateKey(date, timeZone)}T00:00:00Z`);
  return Math.round((there - here) / 86_400_000);
}

const offsetFormatters = new Map<string, Intl.DateTimeFormat>();

function offsetLabel(date: Date, timeZone: string) {
  let formatter = offsetFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    });
    offsetFormatters.set(timeZone, formatter);
  }
  const value = formatter
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;
  return value ?? "";
}

function thaiDate(date: Date) {
  const parts = new Intl.DateTimeFormat("th-TH", {
    timeZone: BANGKOK,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date);
  const read = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${read("weekday")}ที่ ${read("day")} ${read("month")} พ.ศ. ${read("year")}`;
}

type Phase = {
  greeting: string;
  mood: string;
  blobA: string;
  blobB: string;
  accent: string;
};

function phaseFor(hour: number): Phase {
  if (hour >= 5 && hour < 11) {
    return {
      greeting: "อรุณสวัสดิ์ ☀️",
      mood: "เช้าแล้ว ได้เวลาลุกขึ้นมาทำอะไรดี ๆ",
      blobA: "#f59e0b",
      blobB: "#fb7185",
      accent: "text-amber-300",
    };
  }
  if (hour >= 11 && hour < 15) {
    return {
      greeting: "เที่ยงแล้ว 🍜",
      mood: "กลางวันแล้ว อย่าลืมกินข้าว",
      blobA: "#38bdf8",
      blobB: "#22d3ee",
      accent: "text-sky-300",
    };
  }
  if (hour >= 15 && hour < 18.5) {
    return {
      greeting: "บ่ายคล้อยแล้ว 🌤️",
      mood: "แดดเริ่มอ่อน ใกล้เลิกงานแล้ว",
      blobA: "#fb923c",
      blobB: "#f472b6",
      accent: "text-orange-300",
    };
  }
  if (hour >= 18.5 && hour < 22) {
    return {
      greeting: "หัวค่ำแล้ว 🌆",
      mood: "ฟ้าเริ่มมืด ได้เวลาพักผ่อน",
      blobA: "#a78bfa",
      blobB: "#f472b6",
      accent: "text-violet-300",
    };
  }
  return {
    greeting: "ดึกแล้ว 🌙",
    mood: "กลางคืนแล้ว ใครยังไม่นอนบ้าง",
    blobA: "#6366f1",
    blobB: "#0ea5e9",
    accent: "text-indigo-300",
  };
}

function formatStopwatch(ms: number) {
  const centis = Math.floor(ms / 10);
  const cs = centis % 100;
  const totalSeconds = Math.floor(centis / 100);
  const s = totalSeconds % 60;
  const m = Math.floor(totalSeconds / 60) % 60;
  const h = Math.floor(totalSeconds / 3600);
  return h > 0
    ? `${h}:${pad2(m)}:${pad2(s)}.${pad2(cs)}`
    : `${pad2(m)}:${pad2(s)}.${pad2(cs)}`;
}

export function ClockBoard() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const parts = now
    ? clockParts(now, BANGKOK)
    : { h: 0, m: 0, s: 0 };
  const phase = phaseFor(parts.h + parts.m / 60);
  const secondsOfDay = parts.h * 3600 + parts.m * 60 + parts.s;
  const dayPercent = Math.round((secondsOfDay / 86_400) * 100);

  return (
    <div
      className="relative flex min-h-screen flex-1 flex-col text-white"
      style={{
        background: `radial-gradient(52rem 38rem at 0% 0%, ${phase.blobA}38, transparent 70%), radial-gradient(46rem 34rem at 100% 100%, ${phase.blobB}38, transparent 70%), #06070d`,
      }}
    >

      <main className="relative mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8 sm:gap-7 sm:px-6 sm:py-12">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg">
              🕒
            </span>
            <span className="text-sm font-medium tracking-wide text-white/70">
              เว็บนาฬิกา
            </span>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">
            เวลาไทย GMT+7
          </span>
        </header>

        <section className="rounded-3xl border border-white/10 bg-white/[0.05] p-5 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
          <p className="text-sm text-white/55">
            {now ? thaiDate(now) : "กำลังโหลดวันที่"}
          </p>

          <div className="mt-3 flex items-baseline font-mono text-white tabular-nums">
            <span className="text-[clamp(3.2rem,17vw,6.5rem)] font-semibold leading-none tracking-tight">
              {now ? pad2(parts.h) : "--"}
            </span>
            <span className="px-1 text-[clamp(2rem,9vw,4rem)] leading-none text-white/40">
              :
            </span>
            <span className="text-[clamp(3.2rem,17vw,6.5rem)] font-semibold leading-none tracking-tight">
              {now ? pad2(parts.m) : "--"}
            </span>
            <span className={`ml-2 self-end pb-2 text-[clamp(1.1rem,5vw,1.75rem)] font-medium ${phase.accent}`}>
              {now ? pad2(parts.s) : "--"}
            </span>
          </div>

          <p className="mt-3 text-base font-medium">{phase.greeting}</p>
          <p className="text-sm text-white/55">{phase.mood}</p>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-white/45">
              <span>วันนี้ผ่านไป</span>
              <span className="font-mono tabular-nums">{dayPercent}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400 transition-[width] duration-700"
                style={{ width: `${dayPercent}%` }}
              />
            </div>
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-medium text-white/70">
              เวลาเมืองอื่น
            </h2>
            <span className="text-xs text-white/40">อัปเดตทุกวินาที</span>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CITIES.map((city) => {
              const offset = now ? dayOffset(now, city.zone) : 0;
              return (
                <li
                  key={city.zone}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm text-white/70">
                      {city.name}
                    </span>
                    <span className="shrink-0 text-[10px] text-white/40">
                      {now ? offsetLabel(now, city.zone) : ""}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    {now ? timeText(now, city.zone) : "--:--:--"}
                  </p>
                  <p className="mt-0.5 h-4 text-xs text-white/40">
                    {offset === 1
                      ? "พรุ่งนี้"
                      : offset === -1
                        ? "เมื่อวาน"
                        : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <Stopwatch />
      </main>

      <footer className="relative pb-8 text-center text-xs text-white/30">
        ทุกอย่างทำงานในเบราว์เซอร์ ไม่มีการเก็บข้อมูลของคุณ
      </footer>
    </div>
  );
}

function Stopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef(0);
  const baseRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed(baseRef.current + (performance.now() - startRef.current));
    }, 31);
    return () => window.clearInterval(id);
  }, [running]);

  const start = () => {
    startRef.current = performance.now();
    setRunning(true);
  };

  const stop = () => {
    baseRef.current = elapsed;
    setRunning(false);
  };

  const reset = () => {
    baseRef.current = 0;
    startRef.current = 0;
    setElapsed(0);
    setRunning(false);
    setLaps([]);
  };

  const lap = () => {
    setLaps((previous) => [elapsed, ...previous]);
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-white/70">นาฬิกาจับเวลา</h2>
        <span className="text-xs text-white/40">
          {laps.length > 0 ? `บันทึกไว้ ${laps.length} รอบ` : "กดเริ่มได้เลย"}
        </span>
      </div>

      <p className="mt-3 text-center font-mono text-[clamp(2.6rem,13vw,4rem)] font-semibold leading-none tabular-nums">
        {formatStopwatch(elapsed)}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={running ? stop : start}
          className={`col-span-2 h-14 rounded-2xl text-base font-semibold transition active:scale-[0.98] sm:col-span-1 ${
            running
              ? "bg-rose-500/90 text-white hover:bg-rose-500"
              : "bg-emerald-400 text-emerald-950 hover:bg-emerald-300"
          }`}
        >
          {running ? "หยุด" : elapsed > 0 ? "ไปต่อ" : "เริ่ม"}
        </button>
        <button
          type="button"
          onClick={lap}
          disabled={elapsed === 0}
          className="h-14 rounded-2xl border border-white/15 bg-white/5 text-base font-medium text-white transition hover:bg-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          จับรอบ
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={elapsed === 0}
          className="h-14 rounded-2xl border border-white/15 bg-white/5 text-base font-medium text-white transition hover:bg-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          รีเซ็ต
        </button>
      </div>

      {laps.length > 0 && (
        <ol className="mt-4 max-h-52 space-y-1 overflow-y-auto pr-1">
          {laps.map((value, index) => (
            <li
              key={`${index}-${value}`}
              className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm"
            >
              <span className="text-white/50">รอบที่ {laps.length - index}</span>
              <span className="font-mono tabular-nums text-white/85">
                {formatStopwatch(value)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
