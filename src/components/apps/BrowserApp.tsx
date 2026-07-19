import React, { useState, useEffect } from "react";
import { Search, ArrowLeft, ArrowRight, RotateCw, Globe, HelpCircle } from "lucide-react";

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export default function BrowserApp() {
  const [url, setUrl] = useState("google.com");
  const [inputUrl, setInputUrl] = useState("google.com");
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (url.includes("search?q=")) {
      const q = decodeURIComponent(url.split("search?q=")[1]);
      setSearchQuery(q);
      executeSearch(q);
    } else {
      setResults([]);
    }
  }, [url]);

  const executeSearch = async (query: string) => {
    setIsSearching(true);
    try {
      // Simulate/ground real search queries by calling our chat model!
      const prompt = `Perform a mock web search for the query: "${query}". Generate 4 highly realistic web search results. Return EXACTLY as a JSON array where each object has "title", "url" (e.g. https://en.wikipedia.org/wiki/...), "snippet" (2 sentences summary), and "source" (e.g. Wikipedia, Stack Overflow, GitHub, TechCrunch).`;
      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt }),
      });
      if (res.ok) {
        const data = await res.json();
        // Parse JSON output from the model
        let parsed: SearchResult[] = [];
        try {
          const match = data.response.match(/\[[\s\S]*\]/);
          if (match) {
            parsed = JSON.parse(match[0]);
          }
        } catch {
          // Fallback
        }

        if (parsed.length > 0) {
          setResults(parsed);
        } else {
          setResults([
            {
              title: `${query} - Wikipedia Overview`,
              url: `https://en.wikipedia.org/wiki/${encodeURIComponent(query)}`,
              snippet: `A comprehensive knowledge compilation on ${query}. Read the latest articles, historical impacts, and contemporary debates.`,
              source: "Wikipedia",
            },
            {
              title: `How to implement ${query} in modern frameworks`,
              url: `https://stackoverflow.com/questions/tagged/${encodeURIComponent(query)}`,
              snippet: `Struggling with ${query}? Browse questions, answers, and solutions from top tech engineers and developer professionals.`,
              source: "Stack Overflow",
            },
          ]);
        }
      }
    } catch {
      // Fallback
    } finally {
      setIsSearching(false);
    }
  };

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault();
    let target = inputUrl.trim();
    if (!target) return;

    if (!target.includes(".") && target) {
      target = `google.com/search?q=${encodeURIComponent(target)}`;
    }
    setUrl(target);
    setInputUrl(target);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const targetUrl = `google.com/search?q=${encodeURIComponent(searchQuery)}`;
    setUrl(targetUrl);
    setInputUrl(targetUrl);
  };

  return (
    <div className="flex flex-col h-full bg-[#0d1117] font-sans text-slate-100 text-xs overflow-hidden">
      {/* Browser Bar */}
      <div className="bg-[#161b22] px-3 py-2 border-b border-slate-800 flex items-center gap-2">
        <div className="flex gap-1.5">
          <button className="p-1 rounded text-slate-400 hover:text-slate-100">
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button className="p-1 rounded text-slate-400 hover:text-slate-100">
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button className="p-1 rounded text-slate-400 hover:text-slate-100">
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Address Bar */}
        <form onSubmit={handleNavigate} className="flex-1 flex items-center bg-[#0d1117] border border-slate-800 rounded px-2.5 py-1 text-slate-300 gap-2">
          <Globe className="w-3.5 h-3.5 text-cyan-400/80" />
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            className="flex-1 bg-transparent border-0 p-0 text-[11px] text-slate-100 outline-none focus:ring-0"
          />
        </form>
      </div>

      {/* Browser Window Viewport */}
      <div className="flex-1 overflow-y-auto p-4 bg-[#0d1117] custom-scrollbar">
        {url.includes("google.com/search") ? (
          /* Google Search Simulator Engine */
          <div className="max-w-2xl mx-auto flex flex-col gap-4 font-sans py-4 select-text">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <span className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-red-400 to-yellow-400 uppercase tracking-widest">
                Google
              </span>
              <form onSubmit={handleSearchSubmit} className="flex-1 flex bg-[#161b22] border border-slate-800 rounded-full px-4 py-1.5 items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent border-0 outline-none p-0 text-xs focus:ring-0"
                />
                <button type="submit">
                  <Search className="w-3.5 h-3.5 text-cyan-400" />
                </button>
              </form>
            </div>

            {isSearching ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-cyan-400 font-mono">
                <RotateCw className="w-6 h-6 animate-spin" />
                <span className="text-[10px] uppercase tracking-widest">Fetching Search Grounding...</span>
              </div>
            ) : (
              <div className="flex flex-col gap-5 mt-2">
                <p className="text-[10px] text-slate-400">About 12,400 results (0.42 seconds)</p>
                {results.map((item, idx) => (
                  <div key={idx} className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      {item.source} <span className="text-slate-600">›</span> {item.url}
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-blue-400 hover:underline leading-snug"
                    >
                      {item.title}
                    </a>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{item.snippet}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : url === "google.com" ? (
          /* Landing Google Search Page */
          <div className="max-w-lg mx-auto flex flex-col items-center justify-center h-full min-h-[220px] gap-6">
            <h1 className="text-4xl font-extrabold tracking-widest uppercase">
              <span className="text-blue-500">G</span>
              <span className="text-red-500">o</span>
              <span className="text-yellow-500">o</span>
              <span className="text-blue-500">g</span>
              <span className="text-green-500">l</span>
              <span className="text-red-500">e</span>
            </h1>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (searchQuery.trim()) {
                  setUrl(`google.com/search?q=${encodeURIComponent(searchQuery)}`);
                }
              }}
              className="w-full flex bg-[#161b22] border border-slate-800 rounded-full px-4 py-2 items-center gap-3 focus-within:border-cyan-500/50 shadow-lg"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search Google, YouTube, GitHub, Stack Overflow..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-0 outline-none p-0 text-xs focus:ring-0"
              />
            </form>
          </div>
        ) : (
          /* Simulated generic custom website frame */
          <div className="max-w-xl mx-auto py-8 text-center flex flex-col items-center gap-4 select-text">
            <Globe className="w-12 h-12 text-cyan-400/80" />
            <h2 className="text-base font-bold text-slate-200">Simulated Web Viewport: {url}</h2>
            <p className="text-slate-400 text-[11px] leading-relaxed max-w-sm">
              You have requested custom network gateway protocols outside our primary search sandbox.
              To explore the full internet, use Nova's Search groundings above or ask Nova in the chat panel!
            </p>
            <button
              onClick={() => {
                setUrl("google.com");
                setInputUrl("google.com");
              }}
              className="px-3 py-1.5 rounded bg-slate-800 text-cyan-400 font-bold hover:bg-slate-700 text-[10px]"
            >
              Return to Google Search
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
