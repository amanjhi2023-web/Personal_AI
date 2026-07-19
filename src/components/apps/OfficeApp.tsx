import React, { useState } from "react";
import { GeneratedOfficeFile } from "../../types";
import { FileDown, FileSpreadsheet, Film, FileText, Check, Activity } from "lucide-react";

interface OfficeAppProps {
  onLogAction?: (type: any, message: string) => void;
}

export default function OfficeApp({ onLogAction }: OfficeAppProps) {
  const [docType, setDocType] = useState<"pdf" | "word" | "powerpoint" | "excel">("pdf");
  const [fileName, setFileName] = useState("nova_report.md");
  const [title, setTitle] = useState("AI Workspace Analysis Report");
  const [topic, setTopic] = useState("Exploring LLM System Capabilities");

  const [headings, setHeadings] = useState(["Executive Summary", "System Architectures", "Core Metrics"]);
  const [bodies, setBodies] = useState([
    "This documentation explores sandbox container workspaces controlled by local AI architectures.",
    "Integrated web portals bridge natural speech commands with terminal system subprocesses.",
    "CPU usage samples and RAM indicators prove hyper-efficient telemetry ratios throughout the testing grid.",
  ]);

  const [isBuilding, setIsBuilding] = useState(false);
  const [downloadLink, setDownloadLink] = useState<string | null>(null);

  const handleBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBuilding(true);
    setDownloadLink(null);

    // Prepare nicely formatted content based on type
    let fileContent = "";
    if (docType === "pdf" || docType === "word") {
      fileContent = `# ${title}\n\n**Topic:** ${topic}\n**Date:** ${new Date().toLocaleDateString()}\n\n---\n\n`;
      headings.forEach((h, i) => {
        fileContent += `## ${i + 1}. ${h}\n${bodies[i]}\n\n`;
      });
    } else if (docType === "powerpoint") {
      fileContent = `=========================================\nSLIDE PRESENTATION: ${title}\n=========================================\n\n`;
      fileContent += `[SLIDE 1: COVER]\nTitle: ${title}\nSubtitle: ${topic}\n\n`;
      headings.forEach((h, i) => {
        fileContent += `[SLIDE ${i + 2}: ${h.toUpperCase()}]\n- Header: ${h}\n- Bullet: ${bodies[i]}\n\n`;
      });
    } else {
      fileContent = `Field,Value,Diagnostics\nTitle,${title},OK\nTopic,${topic},OK\n`;
      headings.forEach((h, i) => {
        fileContent += `Section ${i + 1},"${h}","${bodies[i].replace(/"/g, '""')}"\n`;
      });
    }

    try {
      const res = await fetch("/api/workspace/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: fileName, content: fileContent }),
      });

      if (res.ok) {
        setDownloadLink(fileName);
        if (onLogAction) {
          onLogAction("FILE", `Generated custom office report: ${fileName}`);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsBuilding(false);
    }
  };

  const updateHeading = (index: number, val: string) => {
    const updated = [...headings];
    updated[index] = val;
    setHeadings(updated);
  };

  const updateBody = (index: number, val: string) => {
    const updated = [...bodies];
    updated[index] = val;
    setBodies(updated);
  };

  return (
    <div className="flex flex-col h-full bg-[#050915]/95 font-mono text-slate-100 text-xs p-4 overflow-y-auto custom-scrollbar">
      <div className="max-w-xl mx-auto w-full flex flex-col gap-4">
        {/* Selector Header */}
        <div className="grid grid-cols-4 gap-2 border-b border-slate-800 pb-3">
          <button
            onClick={() => {
              setDocType("pdf");
              setFileName("nova_report.md");
            }}
            className={`p-2 rounded border flex flex-col items-center justify-center gap-1 cursor-pointer ${
              docType === "pdf" ? "bg-cyan-950/20 border-cyan-500/50 text-cyan-300" : "bg-slate-900/40 border-transparent hover:bg-slate-900/80"
            }`}
          >
            <FileText className="w-5 h-5" />
            <span className="text-[9px] uppercase font-bold">PDF Doc</span>
          </button>
          <button
            onClick={() => {
              setDocType("word");
              setFileName("nova_memo.txt");
            }}
            className={`p-2 rounded border flex flex-col items-center justify-center gap-1 cursor-pointer ${
              docType === "word" ? "bg-cyan-950/20 border-cyan-500/50 text-cyan-300" : "bg-slate-900/40 border-transparent hover:bg-slate-900/80"
            }`}
          >
            <FileText className="w-5 h-5 text-blue-400" />
            <span className="text-[9px] uppercase font-bold">Word</span>
          </button>
          <button
            onClick={() => {
              setDocType("powerpoint");
              setFileName("nova_deck.txt");
            }}
            className={`p-2 rounded border flex flex-col items-center justify-center gap-1 cursor-pointer ${
              docType === "powerpoint" ? "bg-cyan-950/20 border-cyan-500/50 text-cyan-300" : "bg-slate-900/40 border-transparent hover:bg-slate-900/80"
            }`}
          >
            <Film className="w-5 h-5 text-orange-400" />
            <span className="text-[9px] uppercase font-bold">Slides</span>
          </button>
          <button
            onClick={() => {
              setDocType("excel");
              setFileName("nova_sheet.csv");
            }}
            className={`p-2 rounded border flex flex-col items-center justify-center gap-1 cursor-pointer ${
              docType === "excel" ? "bg-cyan-950/20 border-cyan-500/50 text-cyan-300" : "bg-slate-900/40 border-transparent hover:bg-slate-900/80"
            }`}
          >
            <FileSpreadsheet className="w-5 h-5 text-green-400" />
            <span className="text-[9px] uppercase font-bold">Sheets</span>
          </button>
        </div>

        {/* Builder Form */}
        <form onSubmit={handleBuild} className="bg-slate-900/40 border border-slate-800/80 p-3.5 rounded-md flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-[9px] text-slate-500 font-bold uppercase">Target Filename</span>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="bg-[#040816] border border-slate-800 rounded px-2.5 py-1 text-slate-100 font-bold focus:border-cyan-500/60 focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[9px] text-slate-500 font-bold uppercase">Report Header Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-[#040816] border border-slate-800 rounded px-2.5 py-1 text-slate-100 font-bold focus:border-cyan-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[9px] text-slate-500 font-bold uppercase">Primary Subject / Topic</span>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="bg-[#040816] border border-slate-800 rounded px-2.5 py-1 text-slate-100 focus:border-cyan-500/60 focus:outline-none"
            />
          </div>

          {/* Section Editors */}
          <div className="flex flex-col gap-2.5 border-t border-slate-800/60 pt-3">
            <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">Report Segment Mapping</span>
            {headings.map((heading, idx) => (
              <div key={idx} className="bg-[#060a19]/50 border border-slate-800/40 p-2.5 rounded flex flex-col gap-2">
                <input
                  type="text"
                  value={heading}
                  onChange={(e) => updateHeading(idx, e.target.value)}
                  className="bg-[#040816] border border-slate-800 rounded px-2 py-0.5 text-cyan-300 font-bold focus:outline-none text-[10px]"
                  placeholder={`Heading ${idx + 1}`}
                />
                <textarea
                  value={bodies[idx]}
                  onChange={(e) => updateBody(idx, e.target.value)}
                  className="bg-[#040816] border border-slate-800 rounded px-2 py-1 text-slate-300 text-[10px] h-12 resize-none focus:outline-none"
                  placeholder={`Body Content ${idx + 1}`}
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={isBuilding}
            className="mt-2 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-[#020617] font-bold tracking-widest flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isBuilding ? (
              <>
                <Activity className="w-4 h-4 animate-spin" /> WRITING SEGMENT DATA...
              </>
            ) : (
              "COMPILE & SAVE MODULE"
            )}
          </button>
        </form>

        {/* Build outcome download widget */}
        {downloadLink && (
          <div className="bg-cyan-950/20 border border-cyan-500/40 rounded p-3 flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-cyan-400" />
              <div>
                <div className="font-bold text-cyan-300 text-[11px]">DOCUMENT ASSEMBLY COMPLETE</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Written successfully to relative path: {downloadLink}</div>
              </div>
            </div>
            {/* Download helper using standard text data uri encoding */}
            <a
              href={`/api/workspace/read?filePath=${encodeURIComponent(downloadLink)}`}
              download={downloadLink}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded bg-cyan-600 text-[#020617] font-bold hover:bg-cyan-500 flex items-center gap-1 text-[10px]"
            >
              <FileDown className="w-3.5 h-3.5" /> RETRIEVE
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
