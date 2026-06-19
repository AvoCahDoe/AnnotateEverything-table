import { useDropzone } from "react-dropzone";
import { FileImage, FileText, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  onUpload: (file: File) => void;
  isUploading?: boolean;
}

export function FileDropzone({ onUpload, isUploading }: FileDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "application/pdf": [".pdf"],
      "image/*": [".png", ".jpg", ".jpeg", ".webp"],
    },
    maxFiles: 1,
    disabled: isUploading,
    onDrop: (files) => {
      if (files[0]) onUpload(files[0]);
    },
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-all",
        isDragActive
          ? "border-primary bg-primary/5 scale-[1.01]"
          : "border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40",
        isUploading && "pointer-events-none opacity-60",
      )}
    >
      <input {...getInputProps()} />
      <div className="mb-4 flex gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-600">
          <FileText className="h-6 w-6" />
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
          <FileImage className="h-6 w-6" />
        </div>
      </div>
      <div className="mb-1 flex items-center gap-2 text-sm font-medium">
        <Upload className="h-4 w-4" />
        {isUploading
          ? "Processing…"
          : isDragActive
            ? "Drop to upload"
            : "Drag & drop or click to upload"}
      </div>
      <p className="text-xs text-muted-foreground">PDF, PNG, JPG, WEBP</p>
    </div>
  );
}
