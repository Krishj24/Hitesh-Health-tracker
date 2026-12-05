"use client";

import { useState, useTransition } from "react";

import { markGuideSeen } from "@/lib/actions";

const STEPS = [
  {
    title: "Today",
    body: "The home screen shows your latest blood pressure, sugar and oxygen reading, how long ago each was taken, and whether it is in range. Medicines still due today are listed below.",
  },
  {
    title: "Log a reading",
    body: "Tap Log. Fill in only what you measured, leave the rest blank. The time defaults to now, and a coloured chip shows how each number reads as you type. One remark covers the whole entry.",
  },
  {
    title: "Add your medicines",
    body: "Go to Medicines → Edit list and add each dose time from your prescription. A twice-a-day tablet is two entries. Set a course length in days, or leave it ongoing.",
  },
  {
    title: "Mark doses",
    body: "On the Medicines tab, tap a dose to mark it taken, tap again to undo. Use the arrows or the date at the top to fill in a day you missed. Unmarked past doses show in red.",
  },
  {
    title: "History and export",
    body: "History shows readings over 7, 30 or 90 days with averages, plus how well you kept to your medicines. Settings has a CSV download you can print for your doctor.",
  },
  {
    title: "Make it yours",
    body: "In Settings, add your name and set the target ranges your doctor gave you. The colours are only a prompt to look closer, never a diagnosis. If something feels wrong, call your doctor. Use the sign-out icon on the home screen when done on a shared device.",
  },
];

export default function Guide({ autoOpen }: { autoOpen: boolean }) {
  const [open, setOpen] = useState(autoOpen);
  const [, start] = useTransition();

  function close() {
    setOpen(false);
    if (autoOpen) start(() => markGuideSeen());
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="How to use this app"
        title="How to use this app"
        className="flex h-10 w-10 items-center justify-center rounded-2xl border-0 shadow-sm press
                   bg-white text-lg font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900"
      >
        ?
      </button>

      {open && (
        <div
          className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label="How to use this app"
        >
          <div
            className="sheet-up max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl
                       dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold tracking-tight">Welcome to Vitals monitor</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              A quick tour. Tap the ? on the home screen any time to see this again.
            </p>
            <ol className="mt-4 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full
                               bg-teal-600 text-xs font-bold text-white"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{s.title}</p>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" onClick={close} className="btn-primary mt-5 w-full">
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
