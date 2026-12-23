/** Moldura das telas de acesso (login, esqueci a senha, redefinir, convite). */
export function AuthCard({ subtitle, children }: { subtitle: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-sm space-y-4 p-8">
        <div className="text-center">
          <p className="text-4xl">🌰</p>
          <h1 className="font-serif text-4xl">
            Central<span className="italic text-terracotta">casa</span>
          </h1>
          <p className="label mt-1">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}

export function AuthField(props: {
  name: string;
  label: string;
  type: string;
  minLength?: number;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="label">{props.label}</span>
      <input
        required
        name={props.name}
        type={props.type}
        minLength={props.minLength}
        autoComplete={props.autoComplete}
        className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 outline-none focus:border-terracotta"
      />
    </label>
  );
}

export const authButtonCls =
  "w-full rounded-full bg-forest py-2.5 font-semibold text-paper transition hover:bg-forest-soft disabled:opacity-60";
