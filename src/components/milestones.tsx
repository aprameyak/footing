"use client";

import { useState, useRef } from "react";
import { loadMilestones, milestones } from "@/lib/milestones";

export function Milestones({ login }: { login?: string }) {
  const [results, setResults] = useState<ReturnType<typeof milestones>>();
  const [message, setMessage] = useState("");
  const request = useRef<AbortController | null>(null);

  async function check(name: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResults(undefined);
    setMessage("Checking public contributions…");
    try {
      const awards = await loadMilestones(name, controller.signal);
      if (controller.signal.aborted) return;
      setResults(awards);
      setMessage("Recent public activity for @" + name);
    } catch {
      if (!controller.signal.aborted)
        setMessage(
          "Could not check GitHub. Check the username or try again later.",
        );
    }
  }

  return (
    <details
      className="panel rounded-xl p-4"
      onToggle={(event) => {
        if (!event.currentTarget.open) {
          request.current?.abort();
          setResults(undefined);
          setMessage("");
        }
      }}
    >
      <summary className="cursor-pointer font-medium">
        Contribution milestones
      </summary>
      <p className="my-3 text-sm text-[var(--text-muted)]">
        Check up to ten recently updated merged PRs and three reviewed PRs
        directly on GitHub. Close this panel to hide the results.
      </p>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void check(
            login ??
              String(new FormData(event.currentTarget).get("login")).trim(),
          );
        }}
      >
        {!login && (
          <input
            aria-label="GitHub username"
            placeholder="GitHub username"
            required
            maxLength={39}
            name="login"
            className="border rounded px-3 py-2 min-w-0"
          />
        )}
        <button className="border rounded px-3 py-2" type="submit">
          Check milestones
        </button>
      </form>
      <p role="status" className="my-3 text-sm">
        {message}
      </p>
      {results?.map((item) => (
        <div key={item.name} className="border-t py-3 text-sm">
          <strong>
            {item.name} ·{" "}
            {item.links.length === item.required
              ? "Earned"
              : item.links.length + "/" + item.required}
          </strong>
          <p>{item.goal}</p>
          {item.links.map((link, index) => (
            <a
              key={link}
              href={link}
              className="mr-3 underline"
              target="_blank"
              rel="noreferrer"
            >
              Contribution {index + 1}
            </a>
          ))}
        </div>
      ))}
    </details>
  );
}
