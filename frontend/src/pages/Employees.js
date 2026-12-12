import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { Plus, PencilSimple, Password, CheckCircle, XCircle } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";

const EMPTY = { name: "", email: "", password: "", role: "cashier" };

export default function Employees() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(null); // null | {id?...}
  const [resetFor, setResetFor] = useState(null);
  const [newPass, setNewPass] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/users");
      setUsers(data);
    } catch (e) {
      toast.error(errMsg(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!form.name.trim()) return toast.error("Nome obrigatorio");
    if (!form.email.trim()) return toast.error("Email obrigatorio");
    if (!form.id && (!form.password || form.password.length < 6))
      return toast.error("A senha deve ter no minimo 6 caracteres");
    if (form.id && form.password && form.password.length < 6)
      return toast.error("A senha deve ter no minimo 6 caracteres");
    try {
      if (form.id) await api.put(`/users/${form.id}`, form);
      else await api.post("/users", form);
      toast.success(form.id ? "Funcionario atualizado" : "Funcionario criado");
      setForm(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const toggle = async (u) => {
    try {
      const { data } = await api.post(`/users/${u.id}/toggle`);
      toast.success(data.active ? `${u.name} ativado` : `${u.name} desativado`);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const resetPassword = async () => {
    if (!newPass || newPass.length < 6)
      return toast.error("A senha deve ter no minimo 6 caracteres");
    try {
      await api.post(`/users/${resetFor.id}/reset-password`, { password: newPass });
      toast.success(`Senha redefinida para ${resetFor.name}`);
      setResetFor(null);
      setNewPass("");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">Gestão de Funcionários</h1>
        <button
          data-testid="new-employee-btn"
          onClick={() => setForm({ ...EMPTY })}
          className="ml-auto bg-zinc-950 text-white px-4 py-2 text-sm font-semibold flex items-center gap-2 hover:bg-zinc-800"
        >
          <Plus size={16} weight="bold" /> Novo funcionário
        </button>
      </div>
      <p className="text-sm text-zinc-500 mt-1">
        Administrar contas de acesso ao sistema. Contas desativadas não conseguem entrar.
      </p>

      <div className="mt-6 bg-white border border-zinc-300 overflow-x-auto">
        <table className="w-full text-sm" data-testid="employees-table">
          <thead className="bg-zinc-950 text-white text-left">
            <tr>
              <th className="px-3 py-2">Nome</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Papel</th>
              <th className="px-3 py-2 text-center">Estado</th>
              <th className="px-3 py-2">Criado em</th>
              <th className="px-3 py-2 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr
                key={u.id}
                data-testid={`employee-row-${u.id}`}
                className={i % 2 ? "bg-zinc-50" : ""}
              >
                <td className="px-3 py-2 font-semibold">
                  {u.name}
                  {u.id === user?.id && (
                    <span className="mono text-[10px] text-zinc-400 ml-2">(você)</span>
                  )}
                </td>
                <td className="px-3 py-2 mono text-xs">{u.email}</td>
                <td className="px-3 py-2">
                  <span
                    className={`mono text-[10px] px-2 py-0.5 ${
                      u.role === "admin" ? "bg-zinc-950 text-white" : "bg-zinc-200"
                    }`}
                  >
                    {u.role === "admin" ? "ADMIN" : "CAIXA"}
                  </span>
                </td>
                <td className="px-3 py-2 text-center" data-testid={`employee-status-${u.id}`}>
                  {u.active ? (
                    <span className="inline-flex items-center gap-1 text-green-700 text-xs font-semibold">
                      <CheckCircle size={14} weight="bold" /> Ativo
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-600 text-xs font-semibold">
                      <XCircle size={14} weight="bold" /> Inativo
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 mono text-xs">
                  {u.created_at ? new Date(u.created_at).toLocaleDateString("pt-PT") : "—"}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <button
                    data-testid={`employee-edit-${u.id}`}
                    onClick={() =>
                      setForm({
                        id: u.id,
                        name: u.name,
                        email: u.email,
                        role: u.role,
                        password: "",
                      })
                    }
                    title="Editar"
                    className="text-zinc-600 hover:text-zinc-950 mr-3"
                  >
                    <PencilSimple size={16} />
                  </button>
                  <button
                    data-testid={`employee-reset-${u.id}`}
                    onClick={() => {
                      setResetFor(u);
                      setNewPass("");
                    }}
                    title="Redefinir senha"
                    className="text-zinc-600 hover:text-zinc-950 mr-3"
                  >
                    <Password size={16} />
                  </button>
                  <button
                    data-testid={`employee-toggle-${u.id}`}
                    disabled={u.id === user?.id}
                    onClick={() => toggle(u)}
                    title={u.active ? "Desativar" : "Ativar"}
                    className={`font-semibold text-xs px-2 py-1 border ${
                      u.id === user?.id
                        ? "border-zinc-200 text-zinc-300 cursor-not-allowed"
                        : u.active
                        ? "border-red-300 text-red-600 hover:bg-red-50"
                        : "border-green-300 text-green-700 hover:bg-green-50"
                    }`}
                  >
                    {u.active ? "Desativar" : "Ativar"}
                  </button>
                </td>
              </tr>
            ))}
            {!users.length && (
              <tr>
                <td colSpan={6} className="px-3 py-6 mono text-xs text-zinc-400">
                  Nenhum funcionário registado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white w-full max-w-md border border-zinc-300 p-6" data-testid="employee-form">
            <h3 className="text-xl font-bold">
              {form.id ? "Editar funcionário" : "Novo funcionário"}
            </h3>
            <div className="grid gap-4 mt-4">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wide">Nome</label>
                <input
                  data-testid="employee-name-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wide">Email</label>
                <input
                  data-testid="employee-email-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wide">
                  Senha {form.id ? "(opcional — deixar vazio para manter)" : ""}
                </label>
                <input
                  data-testid="employee-password-input"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Mínimo 6 caracteres"
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-950"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wide">Papel</label>
                <select
                  data-testid="employee-role-input"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="cashier">Operador de Caixa</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                data-testid="employee-cancel-btn"
                onClick={() => setForm(null)}
                className="flex-1 border border-zinc-300 py-3 font-semibold"
              >
                Cancelar
              </button>
              <button
                data-testid="employee-save-btn"
                onClick={save}
                className="flex-1 bg-zinc-950 text-white py-3 font-bold"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {resetFor && (
        <div className="fixed inset-0 bg-zinc-950/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-sm border border-zinc-300 p-6" data-testid="reset-password-modal">
            <h3 className="text-lg font-bold">Redefinir senha</h3>
            <p className="text-sm text-zinc-500 mt-1">{resetFor.name} · {resetFor.email}</p>
            <input
              data-testid="reset-password-input"
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Nova senha (mínimo 6 caracteres)"
              autoFocus
              className="mt-4 w-full border border-zinc-300 px-3 py-3 text-sm focus:border-zinc-950"
            />
            <div className="flex gap-2 mt-4">
              <button
                data-testid="reset-cancel-btn"
                onClick={() => setResetFor(null)}
                className="flex-1 border border-zinc-300 py-2"
              >
                Cancelar
              </button>
              <button
                data-testid="reset-confirm-btn"
                onClick={resetPassword}
                className="flex-1 bg-zinc-950 text-white py-2 font-bold"
              >
                Redefinir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
