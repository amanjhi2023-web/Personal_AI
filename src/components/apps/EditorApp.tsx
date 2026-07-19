import { useEffect, useState } from "react";
import { FileItem } from "../../types";
import { Save, Play, FileCode, Folder, RefreshCw, Layers } from "lucide-react";

interface EditorAppProps {
  initialFilePath?: string;
  onLogAction?: (type: any, message: string) => void;
  onExecuteScript?: (command: string) => void;
}

export default function EditorApp({
  initialFilePath = "",
  onLogAction,
  onExecuteScript,
}: EditorAppProps) {
  const [filePath, setFilePath] = useState(initialFilePath);
  const [content, setContent] = useState("");
  const [fileList, setFileList] = useState<FileItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch files for mini explorer sidebar
  const fetchFileList = async () => {
    try {
      const res = await fetch("/api/workspace/files");
      if (res.ok) {
        const data = await res.json();
        setFileList(data.files || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFileList();
  }, []);

  // Sync if initial file path changes (e.g. from File Explorer)
  useEffect(() => {
    if (initialFilePath) {
      setFilePath(initialFilePath);
      loadFileContent(initialFilePath);
    }
  }, [initialFilePath]);

  const loadFileContent = async (path: string) => {
    try {
      const res = await fetch(`/api/workspace/read?filePath=${encodeURIComponent(path)}`);
      if (res.ok) {
        const data = await res.json();
        setContent(data.content || "");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    if (!filePath.trim()) {
      alert("Please specify a filename / path first.");
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch("/api/workspace/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath, content }),
      });
      if (res.ok) {
        if (onLogAction) {
          onLogAction("FILE", `Saved file: ${filePath}`);
        }
        fetchFileList();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunScript = () => {
    if (!filePath.trim()) return;

    let cmd = "";
    if (filePath.endsWith(".js") || filePath.endsWith(".cjs")) {
      cmd = `node ${filePath}`;
    } else if (filePath.endsWith(".ts")) {
      cmd = `tsx ${filePath}`;
    } else if (filePath.endsWith(".py")) {
      cmd = `python3 ${filePath}`;
    } else {
      alert("Execution is only supported for .py, .js, .ts scripts.");
      return;
    }

    if (onExecuteScript) {
      onExecuteScript(cmd);
      if (onLogAction) {
        onLogAction("COMMAND", `Run script requested: ${cmd}`);
      }
    }
  };

  // Render file list in sidebar
  const renderSidebarItem = (item: FileItem) => {
    if (item.type === "directory") {
      return (
        <div key={item.path} className="pl-1.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-cyan-400 py-1 font-bold">
            <Folder className="w-3.5 h-3.5 fill-cyan-400/10" />
            <span className="truncate text-[10px] uppercase">{item.name}</span>
          </div>
          <div className="pl-3 border-l border-slate-800/80">
            {item.children?.map(renderSidebarItem)}
          </div>
        </div>
      );
    } else {
      return (
        <div
          key={item.path}
          onClick={() => {
            setFilePath(item.path);
            loadFileContent(item.path);
          }}
          className={`pl-1.5 py-1.5 rounded cursor-pointer transition-colors flex items-center gap-1.5 ${
            filePath === item.path
              ? "bg-cyan-950/20 text-cyan-300 font-bold"
              : "text-slate-300 hover:bg-slate-900/60"
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span className="truncate text-[10px]">{item.name}</span>
        </div>
      );
    }
  };

  return (
    <div className="flex h-full bg-[#050814]/95 text-xs text-slate-200 font-mono">
      {/* Mini VS Code Sidebar */}
      <div className="w-48 border-r border-slate-800 bg-[#02050c]/80 flex flex-col p-2 h-full overflow-hidden">
        <div className="flex items-center justify-between text-[10px] font-bold text-cyan-400 border-b border-slate-800/80 pb-2 mb-2">
          <span className="flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> EXPLORER TREE
          </span>
          <button onClick={fetchFileList} className="p-1 hover:text-cyan-400">
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-1">
          {fileList.map(renderSidebarItem)}
        </div>
      </div>

      {/* Editor Main Canvas */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Editor controls */}
        <div className="bg-slate-950/80 border-b border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 mr-4">
            <span className="text-[10px] text-cyan-400">FILE:</span>
            <input
              type="text"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              className="bg-[#0b0f19] border border-slate-800 rounded px-2.5 py-1 text-[11px] text-slate-100 w-full max-w-sm focus:border-cyan-500/60 focus:outline-none"
              placeholder="e.g. src/countdown.py"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-[#020617] font-bold text-[10px] flex items-center gap-1 transition-all"
            >
              <Save className="w-3.5 h-3.5" /> {isSaving ? "SAVING..." : "SAVE"}
            </button>
            {filePath && (filePath.endsWith(".py") || filePath.endsWith(".js") || filePath.endsWith(".ts")) && (
              <button
                onClick={handleRunScript}
                className="px-3 py-1.5 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px] flex items-center gap-1 transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> RUN SCRIPT
              </button>
            )}
          </div>
        </div>

        {/* Text Area with Simulated Code lines */}
        <div className="flex-1 flex overflow-hidden">
          {/* Simulated Line numbers */}
          <div className="w-10 bg-[#02050c]/50 text-slate-600 text-right pr-2 py-3 select-none flex flex-col font-bold border-r border-slate-800/40">
            {Array(Math.max(25, content.split("\n").length))
              .fill(0)
              .map((_, idx) => (
                <div key={idx} className="h-5">
                  {idx + 1}
                </div>
              ))}
          </div>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="flex-1 bg-[#02050c] p-3 text-slate-200 outline-none resize-none overflow-y-auto custom-scrollbar select-text leading-5 h-full border-0 focus:ring-0 whitespace-pre font-mono"
            placeholder="// Write, view, or generate React, Node.js, or Python code here..."
            spellCheck={false}
          />
        </div>
      </div>
    </div>
  );
}
