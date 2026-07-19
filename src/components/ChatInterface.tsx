import React, { useState, useEffect, useRef } from "react";
import { ChatMessage, ActionLog } from "../types";
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  History,
  Activity,
  User,
  Cpu,
  Bot,
  Settings,
  Flame,
  FileCode,
  X,
} from "lucide-react";

interface ChatInterfaceProps {
  chatHistory: ChatMessage[];
  onSendMessage: (text: string) => void;
  isListening: boolean;
  onToggleListening: () => void;
  isSpeaking: boolean;
  isThinking: boolean;
  onToggleSpeaking: () => void;
  actionLogs: ActionLog[];
  assistantName: string;
  onSetAssistantName: (name: string) => void;
  onSpeechVoiceChange: (voiceURI: string) => void;
  onClose?: () => void;
}

export default function ChatInterface({
  chatHistory,
  onSendMessage,
  isListening,
  onToggleListening,
  isSpeaking,
  isThinking,
  onToggleSpeaking,
  actionLogs,
  assistantName,
  onSetAssistantName,
  onSpeechVoiceChange,
  onClose,
}: ChatInterfaceProps) {
  const [inputText, setInputText] = useState("");
  const [activeTab, setActiveTab] = useState<"chat" | "logs" | "settings">("chat");

  // Floating settings parameters
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState("");

  const chatEndRef = useRef<HTMLDivElement>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Populate browser speech synthesis voices
    const populateVoices = () => {
      const available = window.speechSynthesis?.getVoices() || [];
      setVoices(available);
      if (available.length > 0) {
        // Find a female voice by default!
        const femaleKeywords = [
          "google us english",
          "samantha",
          "zira",
          "karen",
          "hazel",
          "moira",
          "tessa",
          "veena",
          "female",
          "woman",
          "en-us",
          "english"
        ];
        
        let foundFemale = available.find((voice) => {
          const name = voice.name.toLowerCase();
          return name.includes("samantha") || name.includes("zira") || name.includes("google us english") || name.includes("karen");
        });

        if (!foundFemale) {
          foundFemale = available.find((voice) => {
            const name = voice.name.toLowerCase();
            return femaleKeywords.some(keyword => name.includes(keyword));
          });
        }

        const chosen = foundFemale || available[0];
        setSelectedVoice(chosen.voiceURI);
        onSpeechVoiceChange(chosen.voiceURI);
      }
    };
    populateVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = populateVoices;
    }
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory, isThinking]);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollTop = logEndRef.current.scrollHeight;
    }
  }, [actionLogs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText);
    setInputText("");
  };

  const handleVoiceSelect = (voiceURI: string) => {
    setSelectedVoice(voiceURI);
    onSpeechVoiceChange(voiceURI);
  };

  return (
    <div className="w-full md:w-[260px] bg-brand-panel border-l border-brand-border flex flex-col h-full z-10 select-none overflow-hidden shrink-0">
      {/* Assistant Panel Header */}
      <div className="h-10 px-3 flex items-center justify-between border-b border-brand-border bg-brand-bg/40 select-none shrink-0">
        <div className="flex items-center gap-1.5">
          <Bot className="w-3.5 h-3.5 text-brand-accent animate-pulse" />
          <span className="text-[10px] font-mono font-bold tracking-widest text-brand-accent uppercase">
            {assistantName} Core
          </span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-brand-bg text-brand-muted hover:text-brand-accent transition-colors cursor-pointer"
            title="Minimize Assistant"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dynamic Tab Switchers */}
      <div className="flex border-b border-brand-border bg-brand-bg/50 p-1 gap-1 select-none">
        <button
          onClick={() => setActiveTab("chat")}
          className={`flex-1 py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer ${
            activeTab === "chat"
              ? "bg-brand-accent-dim text-brand-accent border border-brand-accent/25"
              : "text-brand-muted hover:text-brand-text border border-transparent"
          }`}
        >
          <History className="w-3 h-3" /> DIALOGUE
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          className={`flex-1 py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer ${
            activeTab === "logs"
              ? "bg-brand-accent-dim text-brand-accent border border-brand-accent/25"
              : "text-brand-muted hover:text-brand-text border border-transparent"
          }`}
        >
          <Activity className="w-3 h-3" /> TELEMETRY
        </button>
        <button
          onClick={() => setActiveTab("settings")}
          className={`flex-1 py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer ${
            activeTab === "settings"
              ? "bg-brand-accent-dim text-brand-accent border border-brand-accent/25"
              : "text-brand-muted hover:text-brand-text border border-transparent"
          }`}
        >
          <Settings className="w-3 h-3" /> CONFIG
        </button>
      </div>

      {/* 1. Chat/Dialogue Viewport */}
      {activeTab === "chat" && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-3 custom-scrollbar flex flex-col gap-2.5 bg-brand-panel/30">
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-1.5 w-full select-text leading-relaxed text-[10px] ${
                  msg.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                {/* Avatar Icon */}
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border select-none ${
                    msg.role === "user"
                      ? "bg-brand-accent-dim border-brand-accent/30 text-brand-accent"
                      : "bg-brand-bg border-brand-border text-brand-muted"
                  }`}
                >
                  {msg.role === "user" ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3 text-brand-accent" />}
                </div>

                {/* Message bubble */}
                <div
                  className={`p-2 rounded border max-w-[85%] ${
                    msg.role === "user"
                      ? "bg-brand-accent-dim/40 border-brand-accent/25 text-brand-text"
                      : "bg-brand-bg/90 border-brand-border text-brand-text"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {/* Rendering auto grounding search URLs if present */}
                  {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-brand-border/40 flex flex-col gap-1 text-[8px] text-brand-accent">
                      <span className="font-bold">Sources mapped:</span>
                      {msg.groundingUrls.map((g, idx) => (
                        <a
                          key={idx}
                          href={g.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline flex items-center gap-1 leading-snug"
                        >
                          🌐 {g.title}
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Rendering executed actions feedback list if present */}
                  {msg.actionsExecuted && msg.actionsExecuted.length > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-brand-border/40 flex flex-col gap-1 text-[8px] text-emerald-400">
                      {msg.actionsExecuted.map((act, idx) => (
                        <div key={idx} className="flex items-center gap-1 font-bold">
                          <Flame className="w-2.5 h-2.5 text-emerald-500 animate-pulse" /> [AUT_OK] {act}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="flex gap-1.5 w-full text-[10px]">
                <div className="w-5 h-5 rounded border border-brand-border bg-brand-bg flex items-center justify-center text-brand-accent animate-spin">
                  <Bot className="w-3 h-3" />
                </div>
                <div className="p-2 rounded border border-brand-border bg-brand-bg text-brand-accent font-mono animate-pulse uppercase tracking-wider text-[8px]">
                  REASONING THREADS IN PLAY...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Dialog entry and voice triggers */}
          <div className="p-2.5 bg-brand-bg/90 border-t border-brand-border flex flex-col gap-2">
            <form onSubmit={handleSubmit} className="flex gap-1.5">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Ask ${assistantName}...`}
                className="flex-1 bg-brand-panel border border-brand-border rounded px-2 py-1.5 text-[10px] text-brand-text placeholder-brand-muted/70 focus:border-brand-accent/50 focus:outline-none"
              />
              <button
                type="submit"
                className="p-1.5 rounded border border-brand-accent/30 bg-brand-accent-dim hover:bg-brand-accent hover:text-brand-bg text-brand-accent font-bold transition-all"
              >
                <Send className="w-3 h-3 fill-current" />
              </button>
            </form>

            {/* Speech/Voice toggle controls */}
            <div className="flex gap-1.5">
              <button
                onClick={onToggleListening}
                className={`flex-1 py-1 rounded border text-[8px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all ${
                  isListening
                    ? "bg-orange-950/25 text-orange-400 border-orange-500/40 animate-pulse shadow-[0_0_10px_rgba(249,115,22,0.1)]"
                    : "bg-brand-panel text-brand-muted border-brand-border hover:border-brand-accent/40 hover:text-brand-text"
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-3 h-3" /> CLOSE MIC
                  </>
                ) : (
                  <>
                    <Mic className="w-3 h-3" /> WAKE VOICE
                  </>
                )}
              </button>
              <button
                onClick={onToggleSpeaking}
                className={`px-2.5 py-1 rounded border text-[8px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all ${
                  isSpeaking
                    ? "bg-brand-accent-dim text-brand-accent border-brand-accent/40 animate-pulse"
                    : "bg-brand-panel text-brand-muted border-brand-border hover:border-brand-accent/40 hover:text-brand-text"
                }`}
              >
                {isSpeaking ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />} Speech
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. System Log Telemetry Log */}
      {activeTab === "logs" && (
        <div className="flex-1 flex flex-col min-h-0 bg-brand-bg p-2.5 font-mono text-[8px]">
          <div className="border-b border-brand-border pb-1.5 mb-2 text-brand-accent flex items-center justify-between font-bold uppercase">
            <span>Security Diagnostics</span>
            <span>OK</span>
          </div>
          <div
            ref={logEndRef}
            className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-1.5 select-text leading-normal"
          >
            {actionLogs.length === 0 ? (
              <span className="text-brand-muted italic">STANDBY FOR FEEDS.</span>
            ) : (
              actionLogs.map((log) => {
                let color = "text-brand-muted";
                if (log.type === "COMMAND") color = "text-emerald-400";
                else if (log.type === "FILE") color = "text-blue-400";
                else if (log.type === "SECURITY") color = "text-red-400 font-bold";
                else if (log.type === "ALERT") color = "text-orange-400 font-bold animate-pulse";

                return (
                  <div key={log.id} className="flex gap-1 items-start">
                    <span className="text-brand-muted/50">[{log.timestamp}]</span>
                    <span className={`${color} font-bold`}>{log.type}</span>
                    <span className="text-brand-text/90 break-words flex-1">{log.message}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 3. Core configurations/Settings panel */}
      {activeTab === "settings" && (
        <div className="flex-1 p-3 overflow-y-auto custom-scrollbar flex flex-col gap-3 text-brand-text select-text font-mono text-[9px]">
          <div className="flex flex-col gap-1">
            <span className="text-[8px] text-brand-accent font-bold uppercase">Core Designation</span>
            <input
              type="text"
              value={assistantName}
              onChange={(e) => onSetAssistantName(e.target.value)}
              className="bg-brand-bg border border-brand-border rounded px-2 py-1 text-brand-text font-bold outline-none text-[10px] focus:border-brand-accent/50"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[8px] text-brand-accent font-bold uppercase">Synthesized Speaking Voice</span>
            <select
              value={selectedVoice}
              onChange={(e) => handleVoiceSelect(e.target.value)}
              className="bg-brand-bg border border-brand-border rounded px-1.5 py-1 text-brand-text outline-none text-[8px] focus:border-brand-accent/50 max-w-full"
            >
              {voices.length === 0 ? (
                <option value="">Browser default voice</option>
              ) : (
                voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="bg-brand-bg border border-brand-border rounded p-2 leading-relaxed text-brand-muted text-[8px]">
            <span className="text-brand-accent font-bold uppercase block mb-0.5">Telemetry Firewall</span>
            Routines fully operating. Safe mode active.
          </div>

          <div className="flex flex-col gap-2 border-t border-brand-border pt-2.5">
            <span className="text-[8px] text-brand-accent font-bold uppercase">Device Access Gateways</span>
            <div className="flex justify-between items-center text-brand-text border-b border-brand-border/40 pb-1">
              <span>MIC MODULE:</span>
              <span className="text-emerald-400 font-bold">AUTHORIZED</span>
            </div>
            <div className="flex justify-between items-center text-brand-text border-b border-brand-border/40 pb-1">
              <span>TERMINAL PIPING:</span>
              <span className="text-emerald-400 font-bold">CONTAINED</span>
            </div>
            <div className="flex justify-between items-center text-brand-text">
              <span>SYSTEM METRICS:</span>
              <span className="text-emerald-400 font-bold">READ_OK</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
