export type Stage = "idea" | "creating" | "review" | "changes" | "approved" | "published";
export type Platform =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "kwai"
  | "pinterest"
  | "facebook"
  | "x"
  | "linkedin"
  | "blog"
  | "other";
export type Approval = "pendente" | "enviado" | "ajustes" | "aprovado";
export type CampaignKind = "publi" | "projeto";
export type CampaignStatus = "negociando" | "ativa" | "entregue" | "encerrada";

export const STAGES: { id: Stage; label: string; color: string }[] = [
  { id: "idea", label: "Ideia", color: "#c26a12" },
  { id: "creating", label: "Criando", color: "#c26a12" },
  { id: "review", label: "Revisão", color: "#5b58c4" },
  { id: "changes", label: "Alteração", color: "#c26a12" },
  { id: "approved", label: "Aprovado", color: "#3f5234" },
  { id: "published", label: "Publicado", color: "#4f8a8b" },
];

/** Plataformas e os formatos mais usados em cada uma (atalhos no cadastro). */
export const PLATFORMS: { id: Platform; label: string; color: string; formats: string[] }[] = [
  { id: "instagram", label: "Instagram", color: "#c1477e", formats: ["Reels", "Carrossel", "Foto", "Stories", "Live"] },
  { id: "tiktok", label: "TikTok", color: "#2f2a26", formats: ["Vídeo", "Carrossel de fotos", "Live"] },
  { id: "youtube", label: "YouTube", color: "#c0392b", formats: ["Vídeo longo", "Shorts", "Live", "Comunidade"] },
  { id: "kwai", label: "Kwai", color: "#e8730c", formats: ["Vídeo curto", "Live"] },
  { id: "pinterest", label: "Pinterest", color: "#bd2031", formats: ["Pin", "Vídeo"] },
  { id: "facebook", label: "Facebook", color: "#3b5998", formats: ["Post", "Reels", "Vídeo", "Stories"] },
  { id: "x", label: "X", color: "#2f2a26", formats: ["Post", "Thread", "Vídeo"] },
  { id: "linkedin", label: "LinkedIn", color: "#0a66c2", formats: ["Post", "Carrossel", "Artigo"] },
  { id: "blog", label: "Blog", color: "#3f5234", formats: ["Artigo", "Newsletter"] },
  { id: "other", label: "Outro", color: "#7a6a58", formats: [] },
];

export const APPROVALS: { id: Approval; label: string; tone: string }[] = [
  { id: "pendente", label: "Enviar p/ marca", tone: "#7a6a58" },
  { id: "enviado", label: "Com a marca", tone: "#5b58c4" },
  { id: "ajustes", label: "Ajustes pedidos", tone: "#b03a26" },
  { id: "aprovado", label: "Aprovado pela marca", tone: "#3f5234" },
];

export const CAMPAIGN_STATUSES: { id: CampaignStatus; label: string }[] = [
  { id: "negociando", label: "Negociando" },
  { id: "ativa", label: "Em andamento" },
  { id: "entregue", label: "Entregue" },
  { id: "encerrada", label: "Encerrada" },
];

export const CAMPAIGN_COLORS = ["#c8843a", "#c56a92", "#5b58c4", "#3f5234", "#4f8a8b", "#b44a3a"];

/** Itens que mais aparecem no checklist de gravação (toque para adicionar). */
export const CHECKLIST_SUGGESTIONS = ["Roupa", "Maquiagem", "Produto da marca", "Cenário", "Iluminação", "Tripé", "Microfone", "Bateria carregada", "Locação"];

export const platformMeta = (p: Platform) => PLATFORMS.find((x) => x.id === p) ?? PLATFORMS[PLATFORMS.length - 1];
export const stageMeta = (s: Stage) => STAGES.find((x) => x.id === s)!;
export const approvalMeta = (a: Approval) => APPROVALS.find((x) => x.id === a)!;
export const isStage = (v: unknown): v is Stage => STAGES.some((s) => s.id === v);
export const isPlatform = (v: unknown): v is Platform => PLATFORMS.some((p) => p.id === v);
export const isApproval = (v: unknown): v is Approval => APPROVALS.some((a) => a.id === v);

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
  campaignId: string | null;
  assigneeId: string | null;
  approval: Approval | null;
  /** Prazo de entrega "YYYY-MM-DD". */
  dueDate: string | null;
  link: string | null;
  coverUrl: string | null;
  /** Data/hora local do agendamento. */
  scheduledDate: string | null;
  scheduledTime: string | null;
  /** Agendado, já passou do horário e ainda não foi publicado. */
  late: boolean;
  checklistDone: number;
  checklistTotal: number;
};

export type CampaignDTO = {
  id: string;
  name: string;
  brand: string | null;
  kind: CampaignKind;
  status: CampaignStatus;
  color: string;
  dueDate: string | null;
  feeCents: number | null;
  paymentDue: string | null;
  paid: boolean;
  contact: string | null;
  notes: string | null;
};

export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
