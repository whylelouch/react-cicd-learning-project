import { useEffect, useState } from "react";
import type { Language } from "../i18n";
import { readHistory, type SavedRun } from "./history";

function readProgress(total: number) {
  const value = Number(localStorage.getItem("progress"));
  return Number.isInteger(value) && value >= 0 && value <= total ? value : 0;
}

function readData(total: number) {
  const language: Language =
    localStorage.getItem("language") === "ru" ? "ru" : "en";
  return {
    language,
    progress: readProgress(total),
    runs: readHistory(localStorage.getItem("runs")),
  };
}

function initialData(total: number) {
  try {
    return { ...readData(total), temporary: false };
  } catch {
    return {
      language: "en" as Language,
      progress: 0,
      runs: [],
      temporary: true,
    };
  }
}

function prepend(runs: SavedRun[], run: Omit<SavedRun, "id">) {
  const id = Math.max(0, ...runs.map((r) => r.id)) + 1;
  return [{ ...run, id }, ...runs].slice(0, 20);
}

export function useSimulatorStorage(total: number) {
  const [data, setData] = useState(() => initialData(total));

  // Read the latest values instead of applying possibly outdated event payloads.
  useEffect(() => {
    if (data.temporary) return;
    function sync(event: StorageEvent) {
      if (
        event.key !== null &&
        !["progress", "runs", "language"].includes(event.key)
      )
        return;
      try {
        if (event.storageArea && event.storageArea !== localStorage) return;
        setData({ ...readData(total), temporary: false });
      } catch {
        setData((previous) => ({ ...previous, temporary: true }));
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [total, data.temporary]);

  function update(key: "language" | "progress", value: Language | number) {
    let temporary = data.temporary;
    if (!temporary) {
      try {
        if (key === "progress" && value !== 0) {
          const current = readProgress(total);
          if (current !== data.progress) {
            setData((previous) => ({ ...previous, progress: current }));
            return;
          }
        }
        localStorage.setItem(key, String(value));
      } catch {
        temporary = true;
      }
    }
    setData((previous) => ({
      ...previous,
      [key]: value,
      temporary: previous.temporary || temporary,
    }));
  }

  function saveRun(run: Omit<SavedRun, "id">) {
    function inMemory() {
      setData((previous) => ({
        ...previous,
        temporary: true,
        runs: prepend(previous.runs, run),
      }));
    }
    if (data.temporary) return inMemory();
    function append() {
      const runs = prepend(readHistory(localStorage.getItem("runs")), run);
      localStorage.setItem("runs", JSON.stringify(runs));
      setData((previous) => ({ ...previous, runs }));
    }
    // Serialize the read-modify-write across tabs where Web Locks are available.
    try {
      if (navigator.locks)
        void navigator.locks.request("simulator-runs", append).catch(inMemory);
      else append();
    } catch {
      inMemory();
    }
  }

  return {
    ...data,
    saveRun,
    setLanguage: (language: Language) => update("language", language),
    setProgress: (progress: number) => update("progress", progress),
  };
}
