import { ResetForm } from "./reset-form";

export default async function RedefinirSenhaPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <ResetForm token={error ? null : (token ?? null)} />;
}
