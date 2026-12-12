"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { useLang } from "@/components/LangProvider";
import SectionHeading from "@/components/SectionHeading";
import { supabase, type ChatMessage } from "@/lib/supabase";

const MAX_BODY = 500;
const RATE_LIMIT_MS = 5000;
const HISTORY_LIMIT = 50;
const KEEP_DAYS = 30;
const LOAD_TIMEOUT_MS = 10000;

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) =>
      window.setTimeout(() => reject(new Error("timeout")), ms),
    ),
  ]);
}

type LoadState = "loading" | "ready" | "error";

function identityOf(session: Session | null) {
  const meta = session?.user.user_metadata ?? {};
  const username =
    (typeof meta.user_name === "string" && meta.user_name) ||
    (typeof meta.full_name === "string" && meta.full_name) ||
    session?.user.email?.split("@")[0] ||
    "github-user";
  const avatarUrl =
    typeof meta.avatar_url === "string" ? meta.avatar_url : null;
  return { username, avatarUrl };
}

function formatTime(iso: string, lang: "en" | "id") {
  const date = new Date(iso);
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);
  if (abs < 60 * 60 * 24) {
    const rtf = new Intl.RelativeTimeFormat(lang === "id" ? "id" : "en", {
      numeric: "auto",
    });
    if (abs < 60) return rtf.format(diffSeconds, "second");
    if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), "minute");
    return rtf.format(Math.round(diffSeconds / 3600), "hour");
  }
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function Avatar({
  username,
  avatarUrl,
}: {
  username: string;
  avatarUrl: string | null;
}) {
  if (avatarUrl) {
    return (
      // GitHub avatar URLs are user content from Supabase, not build assets.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt=""
        width={36}
        height={36}
        loading="lazy"
        className="h-9 w-9 shrink-0 rounded-full border border-line object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pine font-display text-sm font-bold text-paper"
    >
      {username.slice(0, 1).toUpperCase()}
    </span>
  );
}

export default function ChatSection() {
  const { lang, t } = useLang();
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [waitSeconds, setWaitSeconds] = useState(0);

  const listRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const lastSentRef = useRef(0);
  const loadedOnceRef = useRef(false);
  const returnedFromLoginRef = useRef(false);

  const scrollToBottom = useCallback((smooth: boolean) => {
    const el = listRef.current;
    if (!el) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth && !reduced ? "smooth" : "auto",
    });
  }, []);

  const loadMessages = useCallback(async () => {
    setLoadState((prev) => (loadedOnceRef.current ? prev : "loading"));
    const since = new Date(
      Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString();
    try {
      const { data, error } = await withTimeout(
        supabase
          .from("messages")
          .select("id, user_id, username, avatar_url, body, created_at")
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .limit(HISTORY_LIMIT),
        LOAD_TIMEOUT_MS,
      );
      if (error) throw error;
      loadedOnceRef.current = true;
      setMessages([...(data as ChatMessage[])].reverse());
      setLoadState("ready");
      requestAnimationFrame(() => scrollToBottom(false));
    } catch {
      if (!loadedOnceRef.current) setLoadState("error");
    }
  }, [scrollToBottom]);

  useEffect(() => {
    void loadMessages();
    void withTimeout(supabase.auth.getSession(), LOAD_TIMEOUT_MS)
      .then(({ data }) => setSession(data.session))
      .catch(() => {
        // Session lookup failed or timed out. Stay signed out in the UI;
        // onAuthStateChange below still delivers a session if one arrives.
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "SIGNED_IN") void loadMessages();
    });
    const channel = supabase
      .channel("portfolio-chat")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming].slice(-HISTORY_LIMIT);
          });
          if (nearBottomRef.current) {
            requestAnimationFrame(() => scrollToBottom(true));
          }
        },
      )
      .subscribe((status) => {
        // Realtime is an enhancement only. Reading and sending keep working
        // over REST when the channel errors or times out.
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn(`Chat realtime offline: ${status}`);
        }
      });
    return () => {
      subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, [loadMessages, scrollToBottom]);

  // Returning from GitHub login lands on /?chat=1 with the token fragment.
  // Once the session is read, scroll to the chat and clean the URL back to
  // /#chat without a reload. supabase-js strips the token fragment itself.
  useEffect(() => {
    if (!session || returnedFromLoginRef.current) return;
    if (!new URLSearchParams(window.location.search).has("chat")) return;
    returnedFromLoginRef.current = true;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    document
      .getElementById("chat")
      ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    window.history.replaceState(null, "", "/#chat");
  }, [session]);

  useEffect(() => {
    if (waitSeconds <= 0) return;
    const timer = window.setTimeout(
      () => setWaitSeconds((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [waitSeconds]);

  const login = useCallback(async () => {
    setSendError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      // Query, not hash: Supabase appends the session token as a URL
      // fragment, so a "#chat" redirect would produce "#chat#access_token"
      // and supabase-js would never recognize the session.
      options: { redirectTo: `${window.location.origin}/?chat=1` },
    });
    if (error) setSendError(t.chatSendError);
  }, [t.chatSendError]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const send = useCallback(async () => {
    const body = draft.trim();
    if (!session || !body || sending) return;
    const elapsed = Date.now() - lastSentRef.current;
    if (lastSentRef.current > 0 && elapsed < RATE_LIMIT_MS) {
      setWaitSeconds(Math.ceil((RATE_LIMIT_MS - elapsed) / 1000));
      setSendError(t.chatWait);
      return;
    }
    setSending(true);
    setSendError(null);
    const { username, avatarUrl } = identityOf(session);
    let data: ChatMessage | null = null;
    try {
      const result = await withTimeout(
        supabase
          .from("messages")
          .insert({
            user_id: session.user.id,
            username,
            avatar_url: avatarUrl,
            body: body.slice(0, MAX_BODY),
          })
          .select("id, user_id, username, avatar_url, body, created_at")
          .single(),
        LOAD_TIMEOUT_MS,
      );
      if (result.error) throw result.error;
      data = result.data as ChatMessage;
    } catch {
      setSending(false);
      setSendError(t.chatSendError);
      return;
    }
    setSending(false);
    lastSentRef.current = Date.now();
    setWaitSeconds(RATE_LIMIT_MS / 1000);
    setDraft("");
    if (data) {
      const inserted = data as ChatMessage;
      setMessages((prev) =>
        prev.some((m) => m.id === inserted.id)
          ? prev
          : [...prev, inserted].slice(-HISTORY_LIMIT),
      );
      nearBottomRef.current = true;
      requestAnimationFrame(() => scrollToBottom(true));
    }
  }, [draft, sending, session, scrollToBottom, t.chatSendError, t.chatWait]);

  const me = identityOf(session);
  const canSend =
    Boolean(session) && draft.trim().length > 0 && !sending && waitSeconds <= 0;

  return (
    <section id="chat" className="bg-surface-2 py-24 lg:py-36">
      <div className="section-shell">
        <SectionHeading index="04 / Chat" title={t.chatHeading} />
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <div data-reveal="row" className="lg:col-span-7">
            <p className="eyebrow text-accent-strong">{t.chatStatus}</p>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/85">
              {t.chatBody}
            </p>

            <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-canvas shadow-[0_20px_45px_rgb(16_35_29/0.12)]">
              <div
                ref={listRef}
                role="log"
                aria-live="polite"
                aria-label={t.chatStatus}
                onScroll={(event) => {
                  const el = event.currentTarget;
                  nearBottomRef.current =
                    el.scrollHeight - el.scrollTop - el.clientHeight < 96;
                }}
                className="h-[26rem] overflow-y-auto px-4 py-5 sm:px-6"
              >
                {loadState === "loading" ? (
                  <p className="flex h-full items-center justify-center text-muted">
                    {t.chatLoading}
                  </p>
                ) : loadState === "error" ? (
                  <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                    <p className="text-muted">{t.chatError}</p>
                    <button
                      type="button"
                      onClick={() => void loadMessages()}
                      className="btn-secondary min-h-11"
                    >
                      {t.chatRetry}
                    </button>
                  </div>
                ) : messages.length === 0 ? (
                  <p className="flex h-full items-center justify-center px-4 text-center leading-relaxed text-muted">
                    {t.chatEmpty}
                  </p>
                ) : (
                  <ol className="flex flex-col gap-5">
                    {messages.map((message) => {
                      const own = session?.user.id === message.user_id;
                      return (
                        <li
                          key={message.id}
                          className={`flex gap-3 ${own ? "flex-row-reverse" : ""}`}
                        >
                          <Avatar
                            username={message.username}
                            avatarUrl={message.avatar_url}
                          />
                          <div
                            className={`min-w-0 max-w-[82%] sm:max-w-[75%] ${own ? "text-right" : ""}`}
                          >
                            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                              <span className="font-display font-bold text-ink">
                                {own ? t.chatYou : message.username}
                              </span>
                              <time
                                dateTime={message.created_at}
                                className="text-xs text-muted"
                              >
                                {formatTime(message.created_at, lang)}
                              </time>
                            </p>
                            <p
                              className={`mt-1.5 whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-left leading-relaxed ${
                                own
                                  ? "rounded-tr-md bg-pine text-paper"
                                  : "rounded-tl-md bg-surface text-ink"
                              }`}
                            >
                              {message.body}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              <div className="border-t border-line px-4 py-4 sm:px-6">
                {session ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void send();
                    }}
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="flex min-w-0 items-center gap-2.5 text-sm">
                        <Avatar
                          username={me.username}
                          avatarUrl={me.avatarUrl}
                        />
                        <span className="truncate font-display font-bold text-ink">
                          {me.username}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => void logout()}
                        className="btn-secondary min-h-11 shrink-0 px-4 py-2"
                      >
                        {t.chatLogout}
                      </button>
                    </div>
                    <label
                      htmlFor="chat-message"
                      className="eyebrow text-muted"
                    >
                      {t.chatMessageLabel}
                    </label>
                    <div className="mt-2 flex items-end gap-3">
                      <textarea
                        id="chat-message"
                        value={draft}
                        onChange={(event) =>
                          setDraft(event.target.value.slice(0, MAX_BODY))
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            void send();
                          }
                        }}
                        rows={2}
                        maxLength={MAX_BODY}
                        placeholder={t.chatPlaceholder}
                        className="min-h-11 w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 leading-relaxed text-ink placeholder:text-muted"
                      />
                      <button
                        type="submit"
                        disabled={!canSend}
                        className="btn-primary min-h-11 shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sending ? t.chatSending : t.chatSend}
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
                      <span>{t.chatRules}</span>
                      <span aria-live="polite">
                        {draft.length}/{MAX_BODY}
                      </span>
                    </div>
                    {waitSeconds > 0 && !sendError ? (
                      <p className="mt-2 text-sm text-accent-strong">
                        {t.chatWait} ({waitSeconds})
                      </p>
                    ) : null}
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="leading-relaxed text-muted">
                      {t.chatLoginHint}
                    </p>
                    <button
                      type="button"
                      onClick={() => void login()}
                      className="btn-primary min-h-11"
                    >
                      {t.chatLogin}
                    </button>
                  </div>
                )}
                {sendError ? (
                  <p role="alert" className="mt-3 text-sm text-accent-strong">
                    {sendError}
                    {waitSeconds > 0 ? ` (${waitSeconds})` : ""}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <aside
            data-reveal="scale"
            className="arch-panel h-fit bg-canvas px-6 pb-8 pt-8 shadow-[0_20px_45px_rgb(16_35_29/0.12)] lg:col-span-5 lg:px-8"
          >
            <p className="eyebrow text-accent-strong">Direct route</p>
            <a
              href="mailto:rzhafiz.n@gmail.com"
              className="mt-4 flex min-h-12 items-center break-all font-display text-xl font-bold leading-tight tracking-[-0.02em] text-ink transition-colors hover:text-accent-strong sm:text-2xl"
            >
              rzhafiz.n@gmail.com
            </a>
            <p className="mt-4 leading-relaxed text-muted">
              Bekasi, Indonesia. Remote collaboration welcome.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="mailto:rzhafiz.n@gmail.com" className="btn-primary">
                {t.chatEmail}
              </a>
              <a
                href="https://github.com/NoerHr"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                {t.chatGithub}
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
