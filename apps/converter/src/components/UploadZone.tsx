/**
 * UploadZone — 文件上传区
 *
 * 支持三种上传方式：
 * 1. 点击"选择文件"（input[multiple]）
 * 2. 点击"选择文件夹"（input[webkitdirectory]）
 * 3. 拖拽（单文件/多文件/文件夹均支持，D7：webkitGetAsEntry 递归读取）
 *
 * readEntries 每次最多 100 条，需要循环直到返回空数组（D7）。
 * 过滤：只保留 .xlsx / .xls 文件。
 */

import React, { useRef, useState, useCallback } from "react";
import { Upload, Loader2, FolderOpen, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  onFiles: (files: File[]) => void;
  loading: boolean;
}

const ACCEPT_EXTS = [".xlsx", ".xls"];

function isExcelFile(name: string): boolean {
  return ACCEPT_EXTS.some((ext) => name.toLowerCase().endsWith(ext));
}

/**
 * 递归读取 FileSystemDirectoryEntry 下的所有 Excel 文件（D7）
 * readEntries 每次最多 100 条，需循环至返回空数组
 */
async function readDirectoryEntries(
  dirEntry: FileSystemDirectoryEntry
): Promise<File[]> {
  const files: File[] = [];
  const reader = dirEntry.createReader();

  async function readBatch(): Promise<FileSystemEntry[]> {
    return new Promise((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });
  }

  async function processEntry(entry: FileSystemEntry): Promise<void> {
    if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry;
      if (isExcelFile(fileEntry.name)) {
        const file = await new Promise<File>((resolve, reject) => {
          fileEntry.file(resolve, reject);
        });
        files.push(file);
      }
    } else if (entry.isDirectory) {
      const dirE = entry as FileSystemDirectoryEntry;
      const subFiles = await readDirectoryEntries(dirE);
      files.push(...subFiles);
    }
  }

  // 循环 readEntries 直到返回空数组
  let batch: FileSystemEntry[];
  do {
    batch = await readBatch();
    await Promise.all(batch.map(processEntry));
  } while (batch.length > 0);

  return files;
}

export default function UploadZone({ onFiles, loading }: UploadZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  // GAP-01：记录被过滤掉的非 Excel 文件数量，在 UI 给出提示
  const [ignoredCount, setIgnoredCount] = useState(0);
  // file:// 下拖拽文件夹会因 entry.file() 抛 EncodingError 而无法递归读取，
  // 命中时提示改用"选择文件夹"按钮（该按钮走 input[webkitdirectory] 可用）
  const [folderDropUnsupported, setFolderDropUnsupported] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: File[]) => {
      const excel = files.filter((f) => isExcelFile(f.name));
      const ignored = files.length - excel.length;
      setIgnoredCount(ignored);
      if (excel.length > 0) {
        onFiles(excel);
      }
    },
    [onFiles]
  );

  // 拖拽处理
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // 只在离开最外层容器时取消高亮
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragOver(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);

    if (loading) return;

    // dataTransfer 在事件处理结束后即失效，必须在任何 await 之前同步取出。
    // e.dataTransfer.files 在 file:// 协议下也能被用户手势授权正常读取，
    // 是唯一可靠的普通文件读取来源（entry.file() 在 file:// 下会抛 EncodingError）。
    const plainFiles = Array.from(e.dataTransfer.files);
    const items = Array.from(e.dataTransfer.items);
    const entries = items
      .map((item) =>
        typeof item.webkitGetAsEntry === "function"
          ? item.webkitGetAsEntry()
          : null
      )
      .filter((entry): entry is FileSystemEntry => entry !== null);
    const hasDirectory = entries.some((entry) => entry.isDirectory);

    if (!hasDirectory) {
      // 没有文件夹：直接用 dataTransfer.files 读取，完全绕开会在 file:// 下
      // 抛 EncodingError 的 entry.file() 路径（拖拽普通文件 bug 修复点）
      setFolderDropUnsupported(false);
      handleFiles(plainFiles);
      return;
    }

    // 含文件夹：走 entry 递归读取（D7，在线版 http(s) 下可用）。
    // file:// 下递归会抛错，捕获后降级提示，不崩、不静默失败。
    try {
      const allFiles: File[] = [...plainFiles];
      for (const entry of entries) {
        if (entry.isDirectory) {
          const dirFiles = await readDirectoryEntries(
            entry as FileSystemDirectoryEntry
          );
          allFiles.push(...dirFiles);
        }
      }
      setFolderDropUnsupported(false);
      handleFiles(allFiles);
    } catch {
      setFolderDropUnsupported(true);
    }
  };

  // 文件 input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files));
    }
    // 清空 input，允许重复选同一文件
    e.target.value = "";
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "border-2 border-dashed rounded-lg p-8 text-center transition-colors bg-card",
        dragOver
          ? "border-primary bg-primary/5 shadow-sm cursor-copy"
          : "border-border/60",
        loading && "pointer-events-none opacity-60"
      )}
    >
      {/* 图标 */}
      <div className="flex justify-center mb-4">
        {loading ? (
          <Loader2 className="w-12 h-12 text-primary/50 animate-spin" />
        ) : (
          <Upload className="w-12 h-12 text-primary/50" />
        )}
      </div>

      {/* 说明文字 */}
      <p className="text-sm font-medium text-foreground mb-2">
        {loading
          ? "正在解析文件，请稍候…"
          : "拖拽 .xlsx / .xls 文件或文件夹到这里"}
      </p>
      {!loading && (
        <p className="text-xs text-muted-foreground mb-4">
          文件夹上传支持 Chrome / Edge 最新版
        </p>
      )}
      {/* GAP-01：非 Excel 文件过滤提示 */}
      {!loading && ignoredCount > 0 && (
        <p className="text-xs text-status-warn-fg mb-4">
          已忽略 {ignoredCount} 个非 Excel 文件（仅接受 .xlsx / .xls）
        </p>
      )}
      {/* file:// 下拖拽文件夹会被浏览器阻止读取，提示改用按钮 */}
      {!loading && folderDropUnsupported && (
        <p className="text-xs text-status-warn-fg mb-4">
          file:// 下暂不支持文件夹拖拽，请点"选择文件夹"按钮
        </p>
      )}

      {/* 按钮 */}
      {!loading && (
        <div className="flex justify-center gap-3">
          <Button
            variant="default"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            <FileSpreadsheet className="w-4 h-4" />
            选择文件
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => folderInputRef.current?.click()}
            disabled={loading}
          >
            <FolderOpen className="w-4 h-4" />
            选择文件夹
          </Button>
        </div>
      )}

      {/* 隐藏 input — 单/多文件 */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".xlsx,.xls"
        className="hidden"
        onChange={handleFileInputChange}
      />
      {/* 隐藏 input — 文件夹（webkitdirectory） */}
      <input
        ref={folderInputRef}
        type="file"
        // @ts-expect-error webkitdirectory 是非标准属性
        webkitdirectory=""
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />
    </div>
  );
}
