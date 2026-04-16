export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageKey?: string;       // S3 object key
  imageBase64?: string;    // base64 data (stored locally for display + Claude)
  imageMediaType?: "image/jpeg" | "image/png" | "image/gif" | "image/webp";
  createdAt: string;       // ISO string (serializable for localStorage)
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

export interface UploadResponse {
  key: string;
  url?: string;
}

export interface ChatRequest {
  messages: Message[];
  sessionId: string;
}
