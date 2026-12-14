/** Configurable prototype settings for learner flows. Values are illustrative, not production policy. */
export const cvUploadConfig = {
  maxSizeMb: 5,
  acceptedExtensions: [".pdf", ".docx"],
  acceptedMimeTypes: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  /** Temporary retention for uploaded CVs. Null until the data policy defines a period. */
  retentionDays: null as number | null,
}

export const diagnosticPolicy = {
  freeAttemptsPerEnrollment: 1,
}
