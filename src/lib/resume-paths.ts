// Resumes uploaded to Amazon S3 are recorded on the application as "<user id>/s3/<file>".
// Older resumes kept in the Supabase "job-resumes" bucket use "<user id>/<file>".
const EXTENSION_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export function resumeExtension(fileName: string) {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return ext in EXTENSION_TYPES ? ext : null;
}

export function resumeContentType(ext: string) {
  return EXTENSION_TYPES[ext] ?? "application/octet-stream";
}

export function s3ResumePath(userId: string, fileId: string, ext: string) {
  return `${userId}/s3/${fileId}.${ext}`;
}

export function isS3ResumePath(path: string) {
  return path.split("/")[1] === "s3";
}

/** The S3 object key for a recorded resume path: resumes/<user id>/<file>. */
export function s3KeyFromResumePath(path: string) {
  const [userId, marker, file, ...rest] = path.split("/");
  if (!userId || marker !== "s3" || !file || rest.length > 0) return null;
  return `resumes/${userId}/${file}`;
}
