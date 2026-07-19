import React, { useEffect, useState } from "react";
import { FileItem } from "../../types";
import {
  Folder,
  File,
  Trash2,
  Edit,
  FolderPlus,
  ArrowLeft,
  FileText,
  Activity,
  Code2,
} from "lucide-react";

interface ExplorerAppProps {
  onOpenFileInEditor?: (filePath: string) => void;
  onLogAction?: (type: any, message: string) => void;
}

export default function ExplorerApp({
  onOpenFileInEditor,
  onLogAction,
}: ExplorerAppProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [currentPath, setCurrentPath] = useState<string>(""); // Empty is root
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [newFolderName, setNewFolderName] = useState("");
  const [renameInput, setRenameInput] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);

  // Fetch workspace files
  const fetchFiles = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/workspace/files");
      if (res.ok) {
        const data = await res.json();
        setFiles(data.files || []);
      }
    } catch (err) {
      console.error("Failed to load workspace files", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  // Filter files in current relative path
  const getCurrentDirectoryItems = () => {
    if (!currentPath) return files;
    const parts = currentPath.split("/");
    let current: FileItem[] = files;

    for (const part of parts) {
      const found = current.find((item) => item.name === part && item.type === "directory");
      if (found && found.children) {
        current = found.children;
      } else {
        return [];
      }
    }
    return current;
  };

  const handleDirectoryClick = (folderName: string) => {
    const nextPath = currentPath ? `${currentPath}/${folderName}` : folderName;
    setCurrentPath(nextPath);
    setSelectedFile(null);
    setFileContent("");
  };

  const handleBack = () => {
    if (!currentPath) return;
    const parts = currentPath.split("/");
    parts.pop();
    setCurrentPath(parts.join("/"));
    setSelectedFile(null);
    setFileContent("");
  };

  const handleFileClick = async (file: FileItem) => {
    setSelectedFile(file);
    setIsRenaming(false);
    setRenameInput(file.name);
    try {
      const fullPath = currentPath ? `${currentPath}/${file.name}` : file.name;
      const res = await fetch(`/api/workspace/read?filePath=${encodeURIComponent(fullPath)}`);
      if (res.ok) {
        const data = await res.json();
        setFileContent(data.content || "");
      } else {
        setFileContent("[Binary or Unreadable File]");
      }
    } catch {
      setFileContent("[Error loading file content]");
    }
  };

  // Create folder
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    const folderPath = currentPath ? `${currentPath}/${newFolderName}` : newFolderName;
    try {
      const res = await fetch("/api/workspace/folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderPath }),
      });
      if (res.ok) {
        setNewFolderName("");
        fetchFiles();
        if (onLogAction) onLogAction("FILE", `Created folder in workspace: ${folderPath}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete file/folder
  const handleDeleteItem = async (file: FileItem) => {
    const fullPath = currentPath ? `${currentPath}/${file.name}` : file.name;
    const confirmed = window.confirm(`SECURITY CLEARANCE VERIFICATION: Confirm removal of ${fullPath}?`);
    if (!confirmed) return;

    try {
      const res = await fetch("/api/workspace/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: fullPath }),
      });
      if (res.ok) {
        setSelectedFile(null);
        setFileContent("");
        fetchFiles();
        if (onLogAction) onLogAction("FILE", `Deleted file/folder in workspace: ${fullPath}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Rename file/folder
  const handleRenameItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !renameInput.trim()) return;

    const oldPath = currentPath ? `${currentPath}/${selectedFile.name}` : selectedFile.name;
    const newPath = currentPath ? `${currentPath}/${renameInput}` : renameInput;

    try {
      const res = await fetch("/api/workspace/rename", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPath, newPath }),
      });
      if (res.ok) {
        setIsRenaming(false);
        fetchFiles();
        setSelectedFile(null);
        setFileContent("");
        if (onLogAction) onLogAction("FILE", `Renamed ${oldPath} to ${newPath}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenInEditor = () => {
    if (selectedFile && onOpenFileInEditor) {
      const fullPath = currentPath ? `${currentPath}/${selectedFile.name}` : selectedFile.name;
      onOpenFileInEditor(fullPath);
    }
  };

  const items = getCurrentDirectoryItems();

  return (
    <div className="flex h-full bg-[#030712]/95 font-mono text-xs text-slate-200">
      {/* File Browser Grid Panel */}
      <div className="flex-1 flex flex-col border-r border-slate-800 p-3 h-full overflow-hidden">
        {/* Navigation bar */}
        <div className="flex items-center justify-between gap-2 mb-3 border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2">
            {currentPath && (
              <button
                onClick={handleBack}
                className="p-1 rounded bg-slate-800/50 border border-slate-700 hover:border-cyan-500 hover:text-cyan-400 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
              DIR: / {currentPath || "ROOT"}
            </span>
          </div>

          {/* Create folder trigger */}
          <form onSubmit={handleCreateFolder} className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="New folder..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="px-2 py-0.5 rounded bg-[#0b0f19] border border-slate-800 text-[10px] focus:border-cyan-500/60 focus:outline-none"
            />
            <button
              type="submit"
              className="p-1 rounded bg-cyan-950/20 border border-cyan-800/60 text-cyan-400 hover:bg-cyan-900/30 hover:border-cyan-500"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Directory Items List */}
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center text-cyan-400 gap-2">
            <Activity className="w-6 h-6 animate-spin" />
            <span>POLLING WORKSPACE GRID...</span>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 content-start">
            {items.length === 0 ? (
              <div className="col-span-full py-8 text-center text-slate-500 text-[10px] italic">
                EMPTY DIRECTORY MODULE
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.path}
                  onClick={() => {
                    if (item.type === "directory") {
                      handleDirectoryClick(item.name);
                    } else {
                      handleFileClick(item);
                    }
                  }}
                  className={`p-2.5 rounded border flex flex-col items-center justify-center gap-2 text-center cursor-pointer select-none transition-all ${
                    selectedFile && selectedFile.path === item.path
                      ? "bg-cyan-950/15 border-cyan-500/50 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.1)]"
                      : "bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/80 hover:border-slate-700"
                  }`}
                >
                  {item.type === "directory" ? (
                    <Folder className="w-8 h-8 text-cyan-500 fill-cyan-500/10" />
                  ) : (
                    <File className="w-8 h-8 text-slate-400" />
                  )}
                  <span className="text-[10px] truncate w-full px-1">{item.name}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Selected File Actions & Preview Sidebar */}
      <div className="w-72 bg-[#050b18]/70 p-3 flex flex-col h-full overflow-hidden">
        {selectedFile ? (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="flex items-center gap-1.5 text-cyan-400 border-b border-slate-800 pb-2 mb-3">
              <FileText className="w-4 h-4" />
              <span className="font-bold text-[10px] uppercase tracking-wider truncate">
                File HUD Inspector
              </span>
            </div>

            {/* Title / Rename Panel */}
            <div className="bg-[#0f172a]/90 border border-slate-800 rounded p-2.5 mb-3 flex flex-col gap-1.5">
              {isRenaming ? (
                <form onSubmit={handleRenameItem} className="flex gap-1.5">
                  <input
                    type="text"
                    value={renameInput}
                    onChange={(e) => setRenameInput(e.target.value)}
                    className="flex-1 px-2 py-0.5 rounded bg-[#0b0f19] border border-cyan-600 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 rounded bg-cyan-600 text-[#020617] font-bold text-[10px]"
                  >
                    OK
                  </button>
                </form>
              ) : (
                <div className="flex justify-between items-center">
                  <div className="font-bold truncate text-cyan-300 text-xs flex-1 pr-2">
                    {selectedFile.name}
                  </div>
                  <button
                    onClick={() => setIsRenaming(true)}
                    className="p-1 hover:text-cyan-400 transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="text-[10px] text-slate-400">
                SIZE: {selectedFile.size ? `${(selectedFile.size / 1024).toFixed(1)} KB` : "N/A"}
              </div>
              <div className="text-[9px] text-slate-500">
                UPDATED: {selectedFile.updatedAt ? new Date(selectedFile.updatedAt).toLocaleTimeString() : "N/A"}
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="flex gap-2 mb-3">
              {selectedFile.type === "file" && onOpenFileInEditor && (
                <button
                  onClick={handleOpenInEditor}
                  className="flex-1 py-1.5 rounded bg-cyan-950/20 border border-cyan-800/60 text-cyan-400 flex items-center justify-center gap-1 hover:bg-cyan-900/30 hover:border-cyan-500 hover:text-cyan-300 transition-all"
                >
                  <Code2 className="w-3.5 h-3.5" /> Edit Code
                </button>
              )}
              <button
                onClick={() => handleDeleteItem(selectedFile)}
                className="py-1.5 px-3 rounded bg-red-950/20 border border-red-900/50 text-red-400 hover:bg-red-900/30 hover:border-red-500 hover:text-red-300 transition-all flex items-center justify-center"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* File Content Preview Segment */}
            <div className="flex-1 flex flex-col border border-slate-800 rounded overflow-hidden">
              <div className="bg-slate-900 px-2 py-1 border-b border-slate-800 text-[9px] text-slate-400 font-bold uppercase">
                Raw Content Monitor
              </div>
              <pre className="flex-1 p-2 bg-[#020617] text-[10px] text-slate-300 overflow-auto custom-scrollbar select-text whitespace-pre-wrap leading-relaxed">
                {fileContent}
              </pre>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-center text-[10px] italic px-4">
            SELECT A CYBERNETIC FILE MODULE TO MONITOR DETAILS
          </div>
        )}
      </div>
    </div>
  );
}
