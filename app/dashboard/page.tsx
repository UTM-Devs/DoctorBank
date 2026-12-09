"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import TopNav from "@/components/TopNav";
import { GeminiSparkle } from "@/components/GeminiBankLogo";

type SavedChat = {
  id: string;
  pdfName: string;
  createdAt: string;
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const [chats, setChats] = useState<SavedChat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");

  const fetchChats = useCallback(async () => {
    try {
      const res = await fetch("/api/applications");
      if (res.ok) {
        const data = await res.json();
        setChats(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Failed to fetch chats:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/applications");
        if (res.ok && !cancelled) {
          const data = await res.json();
          setChats(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Failed to fetch chats:", error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this session?")) return;
    try {
      const res = await fetch(`/api/applications?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setChats((prev) => prev.filter((c) => c.id !== id));
        void fetchChats();
      }
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm("Delete ALL saved banking sessions? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/applications?all=true`, { method: "DELETE" });
      if (res.ok) {
        setChats([]);
        void fetchChats();
      }
    } catch (error) {
      console.error("Failed to delete all:", error);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c) => c.pdfName.toLowerCase().includes(q));
  }, [chats, query]);

  return (
    <div className="min-h-dvh bg-surface flex flex-col items-center pt-24 md:pt-28 px-3 sm:px-6 pb-8">
      <TopNav view="dashboard" />

      <div className="w-full max-w-[1260px] flex flex-col lg:flex-row gap-5 lg:gap-7">
        {/* Left Profile & Quick Launch Card */}
        <motion.aside
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full lg:w-[360px] shrink-0"
        >
          <div className="m3-card p-6 sm:p-8 flex flex-col gap-6 shadow-lg shadow-black/5">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-surface-high border border-outline px-3 py-1 text-xs font-semibold text-brand-primary mb-4">
                <GeminiSparkle className="w-3.5 h-3.5" />
                <span>Doctor Bank AI Workspace</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                {session?.user?.name ? `${session.user.name.split(" ")[0]}'s` : "Your"} Dashboard
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-brand-muted leading-relaxed">
                Resume saved PDF application interviews, rate comparisons, and ADK loan advisory
                sessions.
              </p>
            </div>

            <div className="rounded-2xl bg-surface-high border border-outline p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-brand-muted">
                  Saved Sessions
                </p>
                <p className="text-2xl font-extrabold text-foreground mt-0.5">{chats.length}</p>
              </div>
              <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-3 py-1 text-xs font-bold">
                Gemini Unlimited
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <Link
                href="/chat"
                className="w-full rounded-full gemini-gradient-bg text-white font-bold text-sm py-3 px-5 text-center shadow-sm hover:opacity-95 touch-target"
              >
                + New Banking Studio Chat
              </Link>
              <Link
                href="/chat?mode=live"
                className="w-full rounded-full bg-surface-high hover:bg-surface-variant border border-outline text-foreground font-semibold text-sm py-3 px-5 text-center touch-target"
              >
                Start Gemini Live Voice
              </Link>
            </div>
          </div>
        </motion.aside>

        {/* Right Saved Sessions List */}
        <motion.section
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 min-w-0 m3-card p-5 sm:p-7 flex flex-col min-h-[58dvh] lg:h-[720px] shadow-lg shadow-black/5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-outline">
            <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
              Saved Banking Sessions
            </h2>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter sessions..."
                aria-label="Filter saved sessions"
                className="flex-1 sm:w-48 rounded-full bg-surface-high border border-outline px-4 py-2 text-xs sm:text-sm text-foreground placeholder:text-brand-muted outline-none focus:border-brand-primary"
              />
              <button
                type="button"
                onClick={handleDeleteAll}
                disabled={chats.length === 0}
                className="rounded-full bg-red-600 hover:bg-red-700 disabled:bg-surface-variant disabled:text-brand-muted disabled:cursor-not-allowed text-white font-semibold py-2 px-4 text-xs sm:text-sm touch-target"
              >
                Delete All
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
            {isLoading ? (
              <p className="text-brand-muted text-center py-12 text-sm font-medium">
                Loading your saved sessions...
              </p>
            ) : filtered.length === 0 ? (
              <div className="text-center py-14 px-4">
                <p className="text-foreground font-semibold">
                  {chats.length === 0 ? "No saved sessions yet" : "No sessions match your filter"}
                </p>
                <p className="text-sm text-brand-muted mt-1">
                  Start a new Banking Studio chat or upload a PDF form to see it saved here.
                </p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {filtered.map((chat, index) => (
                  <motion.div
                    key={chat.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.35, delay: Math.min(index, 6) * 0.04 },
                    }}
                    exit={{ opacity: 0, x: 40, scale: 0.97, transition: { duration: 0.2 } }}
                    className="rounded-2xl bg-surface-high/60 hover:bg-surface-high border border-outline p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-foreground truncate">{chat.pdfName}</p>
                      <p className="text-xs font-mono text-brand-muted mt-0.5">
                        {new Date(chat.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <Link
                        href={`/chat?id=${chat.id}`}
                        className="rounded-full gemini-gradient-bg text-white font-semibold py-2 px-5 text-xs sm:text-sm hover:opacity-95 touch-target"
                      >
                        Resume
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(chat.id)}
                        aria-label={`Delete ${chat.pdfName}`}
                        className="w-9 h-9 rounded-full border border-red-500/30 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white flex items-center justify-center transition-colors touch-target"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
