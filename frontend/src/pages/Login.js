import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@termilcomercial.ao");
  const [password, setPassword] = useState("admin123");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const r = await login(email, password);
    setLoading(false);
    if (r.ok) nav("/pdv");
    else setError(r.error);
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-stretch">
      <div className="hidden lg:flex flex-col justify-between p-14 w-1/2 border-r border-zinc-800">
        <div className="mono text-xs tracking-widest text-zinc-500">SISTEMA POS · ANGOLA</div>
        <div>
          <h1 className="text-white text-5xl lg:text-6xl font-extrabold leading-[0.95]">
            Termil
            <br />
            Comercial
          </h1>
          <p className="text-zinc-400 mt-6 max-w-md text-base">
            Frente de caixa rápida, controlo de estoque, caderneta de fiado e faturação
            com IVA AGT.
          </p>
          <div className="mono mt-8 flex gap-6 text-zinc-500 text-xs">
            <span>[F1] BUSCA</span>
            <span>[F2] DINHEIRO</span>
            <span>[F9] PAGAR</span>
          </div>
        </div>
        <div className="mono text-xs text-zinc-600">MOEDA: AOA · IVA 14%</div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <form
          onSubmit={submit}
          className="w-full max-w-sm bg-white border border-zinc-300 p-8"
          data-testid="login-form"
        >
          <h2 className="text-2xl font-bold">Entrar</h2>
          <p className="text-sm text-zinc-500 mt-1">Acesso ao ponto de venda</p>

          <label className="block mt-6 text-xs font-semibold uppercase tracking-wide">Email</label>
          <input
            data-testid="login-email-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-zinc-300 px-3 py-3 text-base focus:border-zinc-950 focus:ring-0"
          />

          <label className="block mt-4 text-xs font-semibold uppercase tracking-wide">Senha</label>
          <div className="relative mt-1">
            <input
              data-testid="login-password-input"
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-zinc-300 px-3 py-3 pr-11 text-base focus:border-zinc-950 focus:ring-0"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
              title={showPass ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-0 top-0 h-full px-3 text-zinc-500 hover:text-zinc-950 transition-colors"
            >
              {showPass ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {error && (
            <div data-testid="login-error" className="mt-4 bg-red-600 text-white text-sm px-3 py-2">
              {error}
            </div>
          )}

          <button
            data-testid="login-submit-button"
            disabled={loading}
            className="mt-6 w-full bg-zinc-950 text-white py-4 font-bold hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            {loading ? "A entrar..." : "ENTRAR"}
          </button>

          <div className="mono mt-6 text-[11px] text-zinc-500 leading-relaxed">
            admin@termilcomercial.ao / admin123
            <br />
            caixa@termilcomercial.ao / caixa123
          </div>
        </form>
      </div>
    </div>
  );
}