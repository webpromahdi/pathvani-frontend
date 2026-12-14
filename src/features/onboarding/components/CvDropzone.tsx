"use client"

import { useRef, useState, type DragEvent } from "react"
import { CircleAlertIcon, FileTextIcon, Loader2Icon, RefreshCwIcon, Trash2Icon, UploadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cvUploadConfig } from "@/lib/learner-config"
import { formatFileSize, validateCvFile, type CvUploadInput } from "@/lib/cv-validation"
import { cn } from "@/lib/utils"
import type { CvUploadMetadata } from "@/types/enrollment"

type CvDropzoneProps = {
  uploaded: CvUploadMetadata | null
  progress: number | null
  error: string | null
  removing?: boolean
  onFileSelected: (file: CvUploadInput) => void
  onRemove: () => void
  onRetry?: () => void
}

export default function CvDropzone({ uploaded, progress, error, removing, onFileSelected, onRemove, onRetry }: CvDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const uploading = progress !== null
  const shownError = localError ?? error

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    const input = { fileName: file.name, fileSize: file.size, mimeType: file.type }
    const invalid = validateCvFile(input)
    setLocalError(invalid)
    if (!invalid) onFileSelected(input)
  }

  const browse = () => inputRef.current?.click()

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    if (!uploading) handleFiles(event.dataTransfer.files)
  }

  const hiddenInput = (
    <input
      ref={inputRef}
      type="file"
      accept={[...cvUploadConfig.acceptedExtensions, ...cvUploadConfig.acceptedMimeTypes].join(",")}
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(event) => {
        handleFiles(event.target.files)
        event.target.value = ""
      }}
    />
  )

  if (uploaded && !uploading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 border p-5 sm:flex-row sm:items-center">
          <span className="flex size-11 shrink-0 items-center justify-center bg-secondary text-primary">
            <FileTextIcon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{uploaded.fileName}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {formatFileSize(uploaded.fileSize)} · Uploaded {new Date(uploaded.uploadedAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="lg" className="h-10 flex-1 text-sm sm:flex-none" onClick={browse}>
              <RefreshCwIcon data-icon="inline-start" />
              Replace
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="h-10 flex-1 text-sm text-destructive hover:text-destructive sm:flex-none"
              onClick={onRemove}
              disabled={removing}
            >
              {removing ? <Loader2Icon className="animate-spin" /> : <Trash2Icon data-icon="inline-start" />}
              Remove
            </Button>
          </div>
        </div>
        {shownError ? <ErrorLine message={shownError} /> : null}
        {hiddenInput}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          if (!uploading) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center gap-4 border border-dashed px-6 py-12 text-center transition-colors",
          dragging ? "border-primary bg-secondary" : "border-input bg-surface",
          shownError && !uploading && "border-destructive/50",
        )}
      >
        {uploading ? (
          <div className="flex w-full max-w-sm flex-col gap-3" role="status" aria-live="polite">
            <p className="text-sm font-medium text-foreground">Uploading… {Math.round(progress)}%</p>
            <Progress value={progress} aria-label="Upload progress" className="h-1.5" />
          </div>
        ) : (
          <>
            <span className="flex size-12 items-center justify-center border bg-background text-primary">
              <UploadIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="text-base font-medium text-foreground">Drag and drop your CV here</p>
              <p className="text-sm text-muted-foreground">
                PDF or DOCX, up to {cvUploadConfig.maxSizeMb} MB
              </p>
            </div>
            <Button type="button" variant="outline" size="xl" onClick={browse}>
              Browse Files
            </Button>
          </>
        )}
      </div>
      {shownError && !uploading ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ErrorLine message={shownError} />
          {error && !localError && onRetry ? (
            <Button type="button" variant="outline" size="lg" className="h-9 text-[13px]" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      ) : null}
      {hiddenInput}
    </div>
  )
}

function ErrorLine({ message }: { message: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 text-[13px] text-destructive">
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {message}
    </p>
  )
}
