export type Stage = "idea" | "creating" | "review" | "changes" | "approved" | "published";
export type Platform = "instagram" | "youtube" | "tiktok" | "x" | "pinterest" | "facebook" | "linkedin" | "blog" | "other";

export const STAGES: { id: Stage; label: string; color: string }[] = [
  { id: "idea", label: "Ideia", color: "#c26a12" },
  { id: "creating", label: "Criando", color: "#c26a12" },
  { id: "review", label: "Revisão", color: "#5b58c4" },
  { id: "changes", label: "Alteração", color: "#c26a12" },
  { id: "approved", label: "Aprovado", color: "#3f5234" },
  { id: "published", label: "Publicado", color: "#4f8a8b" },
];

export const PLATFORMS: { id: Platform; label: string; color: string; formats: string[] }[] = [
  { id: "instagram", label: "Instagram", color: "#c1477e", formats: ["Reels", "Carrossel", "Post", "Stories"] },
  { id: "youtube", label: "YouTube", color: "#c0392b", formats: ["Vídeo", "Shorts", "Live"] },
  { id: "tiktok", label: "TikTok", color: "#2f2a26", formats: ["Vídeo", "Live"] },
  { id: "x", label: "X", color: "#2f2a26", formats: ["Post", "Thread", "Vídeo"] },
  { id: "pinterest", label: "Pinterest", color: "#bd2031", formats: ["Pin", "Vídeo"] },
  { id: "facebook", label: "Facebook", color: "#3b5998", formats: ["Post", "Reels", "Vídeo"] },
  { id: "linkedin", label: "LinkedIn", color: "#0a66c2", formats: ["Post", "Carrossel", "Artigo"] },
  { id: "blog", label: "Blog", color: "#3f5234", formats: ["Artigo", "Newsletter"] },
  { id: "other", label: "Outro", color: "#7a6a58", formats: [] },
];

export const platformMeta = (p: Platform) => PLATFORMS.find((x) => x.id === p) ?? PLATFORMS[PLATFORMS.length - 1];
export const stageMeta = (s: Stage) => STAGES.find((x) => x.id === s)!;
export const isStage = (v: unknown): v is Stage => STAGES.some((s) => s.id === v);
export const isPlatform = (v: unknown): v is Platform => PLATFORMS.some((p) => p.id === v);

export type ContentDTO = {
  id: string;
  title: string;
  description: string | null;
  platform: Platform;
  format: string | null;
  stage: Stage;
  score: number | null;
  position: number;
  projectId: string | null;
  link: string | null;
  coverUrl: string | null;
  /** Data/hora local do agendamento. */
  scheduledDate: string | null;
  scheduledTime: string | null;
  /** Agendado, já passou do horário e ainda não foi publicado. */
  late: boolean;
};
