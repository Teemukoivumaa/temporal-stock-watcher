"use client";

import { Toaster } from "sonner";
import "./globals.css";
import { StartWatchForm } from "@/components/StartWatchForm";
import { CreateScheduleForm } from "@/components/CreateScheduleForm";
import { ActiveSchedules } from "@/components/ActiveSchedules";
import { ActiveWatches } from "@/components/ActiveWatches";
import { ThemeToggle } from "@/components/ThemeDoggle";

export default function Home() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-end justify-end mt-4">
        <ThemeToggle />
      </div>
      <header className="mb-12 text-center">
        <h1 className="text-5xl font-extrabold mb-2 tracking-tight gradient-text">
          Stock Watcher
        </h1>
        <p className="text-zinc-400 text-lg">
          Monitor status of your favorite stocks with Temporal
        </p>
      </header>

      <main>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <StartWatchForm />
          <CreateScheduleForm />
        </div>
        <ActiveSchedules />
        <ActiveWatches />
      </main>
      <Toaster position="top-right" theme="dark" />
    </div>
  );
}
