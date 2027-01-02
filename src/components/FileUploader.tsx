import { motion } from 'framer-motion';
import { AlertCircle, FolderOpen, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { formatBytes } from '../utils/formatters';
import { AnimatedButton } from './AnimatedButton';

interface FileUploaderProps {
  accept: string;
  title: string;
  hint: string;
  selectedFile: File | null;
  error: string | null;
  uploadProgress: number;
  onFileSelected: (file: File) => void;
  onRemoveFile: () => void;
  previewNode?: ReactNode;
  metadataLine?: string;
}

export function FileUploader({
  accept,
  title,
  hint,
  selectedFile,
  error,
  uploadProgress,
  onFileSelected,
  onRemoveFile,
  previewNode,
  metadataLine,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = '';
        }}
      />

      {!selectedFile ? (
        <motion.div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          animate={{
            scale: dragging ? 1.01 : 1,
            borderColor: dragging ? '#D2AA77' : 'rgba(237, 227, 213, 0.20)',
          }}
          className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
            dragging
              ? 'bg-[#D2AA77]/10 border-[#D2AA77]'
              : 'bg-[#171513] hover:bg-[#1E1B18] border-[#EDE3D5]/20'
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EDE3D5]/14 bg-[#26221D] text-[#D2AA77]">
            <UploadCloud className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-[#EDE3D5]">{title}</p>
          <p className="mt-1 max-w-md text-xs text-[#C8B9A6] sm:text-sm">
            {hint}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<FolderOpen className="h-4 w-4" />}
              onClick={() => inputRef.current?.click()}
            >
              Browse Files
            </AnimatedButton>
            <span className="text-xs text-[#A79986]">or drag and drop here</span>
          </div>
        </motion.div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#EDE3D5]/14 bg-[#171513]">
          {previewNode && (
            <div className="border-b border-[#EDE3D5]/10 bg-[#151311] p-4">
              {previewNode}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#EDE3D5]">
                {selectedFile.name}
              </p>
              <p className="mt-0.5 text-xs text-[#C8B9A6]">
                {formatBytes(selectedFile.size)}
                {selectedFile.type ? ` • ${selectedFile.type}` : ''}
                {metadataLine ? ` • ${metadataLine}` : ''}
              </p>
              {uploadProgress > 0 && (
                <div className="mt-2.5">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-[#C8B9A6]">
                    <span>File upload progress</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#26221D]">
                    <div
                      className="h-full rounded-full bg-[#D2AA77] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <AnimatedButton
                variant="outline"
                size="sm"
                onClick={() => inputRef.current?.click()}
              >
                Replace
              </AnimatedButton>
              <AnimatedButton
                variant="ghost"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4 text-red-400" />}
                onClick={onRemoveFile}
                className="text-red-400 hover:bg-red-500/10 hover:text-red-300"
              >
                Remove
              </AnimatedButton>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-300 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
