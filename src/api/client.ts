import axios from "axios";

function resolveApiUrl(): string {
  const env = import.meta.env.VITE_API_URL;
  if (env === "") return "";
  if (env) return env;
  return "http://localhost:8000";
}

const API_URL = resolveApiUrl();

export const api = axios.create({
  baseURL: API_URL,
});

export function imageUrl(path: string): string {
  if (path.startsWith("http")) return path;
  if (!API_URL) return path;
  return `${API_URL}${path}`;
}
