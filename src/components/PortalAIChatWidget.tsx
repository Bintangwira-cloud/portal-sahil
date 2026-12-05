"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  X,
  Send,
  RotateCcw,
  Bot,
  User,
  ChevronDown,
  ExternalLink,
  Minimize2,
  Calendar,
  UserCheck,
  FileText,
  HelpCircle,
  Loader2,
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}

interface UserInfo {
  name: string;
  role: string;
  className?: string;
  username?: string;
}

interface PortalAIChatWidgetProps {
  whatsappNumber?: string;
  className?: string;
}

export function PortalAIChatWidget({
  whatsappNumber = "6281535261109",
  className = ""
}: PortalAIChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMounted, setHasMounted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHasMounted(true);
    fetchCurrentUser();

    const handleOpenGlobalEvent = () => {
      setIsOpen(true);
      setIsMinimized(false);
    };

    window.addEventListener("open-sahil-ai-chat", handleOpenGlobalEvent);
    return () => {
      window.removeEventListener("open-sahil-ai-chat", handleOpenGlobalEvent);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen]);

  useEffect(() => {
    if (!hasMounted) return;
    if (isOpen && !isMinimized && window.innerWidth < 640) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen, isMinimized, hasMounted]);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setCurrentUser(data.user);
          initWelcomeMessage(data.user);
          return;
        }
      }
    } catch {
      // ignore unauthenticated state
    }
    initWelcomeMessage(null);
  };

  const initWelcomeMessage = (user: UserInfo | null) => {
    const greeting = user
      ? `Assalamu'alaikum warahmatullahi wabarakatuh, ${
          user.role === "guru" ? "Ustadz" : "Akhi/Ukhti"
        } **${user.name}**.\n\nAna asisten informasi Portal Belajar Sahil. Silakan tanyakan jadwal KBM, perizinan santri, materi pelajaran, atau panduan portal.`
      : `Assalamu'alaikum warahmatullahi wabarakatuh. Ahlan wa sahlan di **Portal Belajar Sahil**.\n\nSilakan tanyakan informasi seputar jadwal KBM, pendaftaran santri, profil Ma'had Ta'shil Ilmu, atau panduan penggunaan portal.`;

    setMessages([
      {
        id: "msg_welcome",
        role: "assistant",
        text: greeting,
        timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      }
    ]);
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, isOpen, isMinimized]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 180);
    }
  }, [isOpen, isMinimized]);

  if (!hasMounted) return null;

  const handleSendMessage = async (textToSend?: string) => {
    const msgText = (textToSend || input).trim();
    if (!msgText || isLoading) return;

    const userMessage: ChatMessage = {
      id: "usr_" + Date.now(),
      role: "user",
      text: msgText,
      timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        text: m.text
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msgText,
          history: historyPayload
        })
      });

      const data = await res.json();
      if (data.user && !currentUser) {
        setCurrentUser(data.user);
      }

      const botMessage: ChatMessage = {
        id: "bot_" + Date.now(),
        role: "assistant",
        text: data.reply || "Afwan, permintaan tersebut belum dapat diproses saat ini.",
        timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: "bot_err_" + Date.now(),
          role: "assistant",
          text: "Afwan, koneksi ke server terganggu. Silakan periksa jaringan antum dan coba kembali.",
          timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    initWelcomeMessage(currentUser);
  };

  const cleanWaNumber = whatsappNumber.replace(/[^0-9]/g, "").replace(/^0/, "62");
  const waUrl = `https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(
    "Assalamu'alaikum Asisten Sahil, ana ingin bertanya..."
  )}`;

  const quickChips = [
    { label: "Jadwal hari ini", icon: Calendar, query: "Tolong tampilkan jadwal KBM hari ini" },
    { label: "Profil saya", icon: UserCheck, query: "Apakah kamu tahu saya siapa?" },
    { label: "Izin sakit", icon: FileText, query: "Bagaimana prosedur izin sakit santri?" },
    { label: "Panduan portal", icon: HelpCircle, query: "Apa saja fitur utama di Portal Sahil?" }
  ];

  const renderFormattedText = (rawText: string) => {
    const lines = rawText.split("\n");
    return lines.map((line, lIdx) => {
      const parts = line.split(/(\*\*.*?\*\*|\*[^*\n]+?\*|\[.*?\]\(.*?\)|\bhttps?:\/\/[^\s]+)/g);

      return (
        <span key={lIdx} className="block min-h-[1.1rem]">
          {parts.map((part, pIdx) => {
            if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
              return (
                <strong key={pIdx} className="font-semibold text-inherit">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith("*") && part.endsWith("*") && part.length > 2 && !part.slice(1, -1).includes("*")) {
              return (
                <strong key={pIdx} className="font-semibold text-inherit">
                  {part.slice(1, -1)}
                </strong>
              );
            }
            if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
              const textMatch = part.match(/\[(.*?)\]/);
              const urlMatch = part.match(/\((.*?)\)/);
              return (
                <a
                  key={pIdx}
                  href={urlMatch ? urlMatch[1] : "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium hover:opacity-80"
                >
                  {textMatch ? textMatch[1] : part}
                </a>
              );
            }
            if (part.startsWith("http://") || part.startsWith("https://")) {
              return (
                <a
                  key={pIdx}
                  href={part}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium break-all hover:opacity-80"
                >
                  {part}
                </a>
              );
            }
            return part;
          })}
        </span>
      );
    });
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex flex-col justify-end sm:items-end p-0 sm:p-6 sm:pointer-events-none">
          <div
            className="sm:hidden absolute inset-0 bg-black/50"
            onClick={() => setIsOpen(false)}
          />

          <div
            role="dialog"
            aria-label="Asisten Sahil"
            className={`relative sm:pointer-events-auto w-full sm:w-[392px] bg-m3-surface rounded-t-2xl sm:rounded-2xl shadow-m3-3 border border-m3-outline flex flex-col overflow-hidden transition-[height] duration-200 ease-academic ${
              isMinimized
                ? "h-16"
                : "h-[84dvh] max-h-[84dvh] sm:h-[540px] sm:max-h-[82vh]"
            }`}
          >
            <div className="sm:hidden w-10 h-1 bg-m3-outline rounded-full mx-auto my-2 shrink-0" />

            <div className="bg-mti-navy dark:bg-[#17232D] px-4 py-3 text-white flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
                  <Bot className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold truncate">Asisten Sahil</h4>
                    <span className="text-[11px] font-mono text-[#D8EAF2]">24/7</span>
                  </div>
                  <p className="text-xs text-[#D8EAF2]/85 truncate">
                    {currentUser ? currentUser.name : "Layanan informasi portal"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors duration-150 ease-academic text-[#D8EAF2] hover:text-white"
                  title="Buka chat di WhatsApp"
                  aria-label="Buka chat di WhatsApp"
                >
                  <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                </a>

                <button
                  type="button"
                  onClick={handleResetChat}
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors duration-150 ease-academic text-[#D8EAF2] hover:text-white cursor-pointer"
                  title="Mulai ulang percakapan"
                  aria-label="Mulai ulang percakapan"
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="hidden sm:inline-flex w-8 h-8 rounded-lg hover:bg-white/10 items-center justify-center transition-colors duration-150 ease-academic text-[#D8EAF2] hover:text-white cursor-pointer"
                  title={isMinimized ? "Perbesar jendela" : "Kecilkan jendela"}
                  aria-label={isMinimized ? "Perbesar jendela" : "Kecilkan jendela"}
                >
                  {isMinimized ? <ChevronDown className="w-4 h-4 rotate-180" strokeWidth={1.5} /> : <Minimize2 className="w-4 h-4" strokeWidth={1.5} />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors duration-150 ease-academic text-[#D8EAF2] hover:text-white cursor-pointer"
                  title="Tutup asisten"
                  aria-label="Tutup asisten"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs bg-m3-background scroll-smooth custom-scrollbar">
                  {messages.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <div
                        key={msg.id}
                        className={`flex gap-2 ${isUser ? "flex-row-reverse items-end" : "flex-row items-start"}`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                            isUser
                              ? "bg-mti-navy text-white border-mti-navy dark:bg-[#004D68] dark:border-[#004D68]"
                              : "bg-m3-surface text-m3-onSurfaceVariant border-m3-outline"
                          }`}
                        >
                          {isUser ? <User className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        </div>

                        <div
                          className={`max-w-[84%] px-3.5 py-2.5 rounded-xl leading-relaxed ${
                            isUser
                              ? "bg-mti-navy text-white dark:bg-[#004D68] dark:text-[#BDE7FF]"
                              : "bg-m3-surface text-m3-onSurface border border-m3-outline"
                          }`}
                        >
                          <div className="space-y-1 text-xs sm:text-[13px]">{renderFormattedText(msg.text)}</div>
                          <div
                            className={`text-[11px] mt-1.5 text-right font-mono tabular-nums ${
                              isUser ? "text-white/75 dark:text-[#BDE7FF]/80" : "text-m3-onSurfaceVariant"
                            }`}
                          >
                            {msg.timestamp}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {isLoading && (
                    <div className="flex gap-2 items-center text-m3-onSurfaceVariant">
                      <div className="w-7 h-7 rounded-lg bg-m3-surface border border-m3-outline flex items-center justify-center">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-m3-primary" strokeWidth={1.5} />
                      </div>
                      <div className="bg-m3-surface border border-m3-outline px-3.5 py-2 rounded-xl text-xs">
                        Menyiapkan jawaban...
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                <div className="px-3 py-2 bg-m3-surface border-t border-m3-outline flex flex-wrap items-center gap-1.5 shrink-0">
                  {quickChips.map((chip, idx) => {
                    const ChipIcon = chip.icon;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSendMessage(chip.query)}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-m3-surfaceLow hover:bg-m3-primaryContainer text-m3-onSurface hover:text-m3-onPrimaryContainer rounded-lg text-xs font-medium shrink-0 transition-colors duration-150 ease-academic border border-m3-outline cursor-pointer disabled:opacity-50"
                      >
                        <ChipIcon className="w-3.5 h-3.5 text-m3-onSurfaceVariant" strokeWidth={1.5} />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 bg-m3-surface border-t border-m3-outline shrink-0 pb-safe">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Tanya jadwal, materi, atau izin"
                      disabled={isLoading}
                      className="flex-1 h-10 bg-m3-surfaceLow text-m3-onSurface text-base sm:text-xs px-3 rounded-xl border border-m3-outline focus:border-m3-primary outline-none transition-colors duration-150 ease-academic placeholder:text-m3-onSurfaceVariant disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || isLoading}
                      className="w-10 h-10 bg-mti-navy hover:bg-mti-navyLight dark:bg-m3-primary dark:text-m3-onPrimary text-white rounded-xl disabled:opacity-40 transition-colors duration-150 ease-academic cursor-pointer flex items-center justify-center shrink-0"
                      title="Kirim pesan"
                      aria-label="Kirim pesan"
                    >
                      <Send className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </form>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-m3-onSurfaceVariant px-1">
                    <span>Enter untuk mengirim</span>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-m3-primary hover:underline flex items-center gap-1"
                    >
                      <span>Lanjut ke WhatsApp</span>
                      <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {!isOpen && (
        <div
          className={`fixed z-40 right-4 bottom-20 md:right-6 md:bottom-6 flex items-center gap-2 select-none font-sans ${className}`}
        >
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setIsMinimized(false);
            }}
            className="flex items-center gap-2 h-11 px-3.5 bg-m3-surface hover:bg-m3-surfaceLow text-m3-onSurface rounded-xl shadow-m3-2 border border-m3-outline text-xs font-medium transition-colors duration-150 ease-academic cursor-pointer"
            aria-label="Buka Asisten Sahil"
          >
            <MessageSquare className="w-4 h-4 text-m3-primary" strokeWidth={1.5} />
            <span>Tanya Sahil</span>
          </button>
        </div>
      )}
    </>
  );
}

export const WhatsAppBotFloatingButton = PortalAIChatWidget;
