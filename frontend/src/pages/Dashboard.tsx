import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { TaskResult, UserLog } from "../types";

export default function Dashboard() {
  const { user, refresh } = useAuth();
  const [logs, setLogs] = useState<UserLog[]>([]);
  const [result, setResult] = useState<TaskResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<"basic" | "premium" | null>(null);

  const loadLogs = async () => {
    const { data } = await api.get<UserLog[]>("/api/logs");
    setLogs(data);
  };

  useEffect(() => {
    loadLogs().catch(() => {});
  }, []);

  const runTask = async (kind: "basic" | "premium") => {
    setLoading(kind);
    setError(null);
    setResult(null);
    try {
      const { data } = await api.get<TaskResult>(`/api/tasks/${kind}`);
      setResult(data);
      await loadLogs();
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? "Error ejecutando la tarea");
    } finally {
      setLoading(null);
    }
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-gray-600">Hola, {user.email}</p>
        </div>
        <button
          onClick={() => refresh()}
          className="text-sm text-gray-500 underline hover:text-gray-700"
        >
          Refrescar estado
        </button>
      </header>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Estado de suscripción</h2>
        {user.is_premium ? (
          <div className="rounded border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
            <p className="font-medium">Plan Premium activo</p>
            <p className="text-sm">Tienes acceso completo a todas las funciones.</p>
          </div>
        ) : (
          <div className="rounded border border-gray-200 bg-gray-50 p-4">
            <p className="mb-2 font-medium text-gray-800">Plan Free</p>
            <p className="mb-3 text-sm text-gray-600">
              Mejora a Premium para desbloquear funciones avanzadas.
            </p>
            <Link
              to="/"
              className="inline-block rounded bg-black px-4 py-2 text-sm text-white hover:bg-gray-800"
            >
              Ver planes
            </Link>
          </div>
        )}
      </section>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Tareas</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => runTask("basic")}
            disabled={loading !== null}
            className="rounded bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700 disabled:opacity-50"
          >
            {loading === "basic" ? "Ejecutando…" : "Ejecutar tarea básica"}
          </button>
          <button
            onClick={() => runTask("premium")}
            disabled={loading !== null || !user.is_premium}
            title={!user.is_premium ? "Requiere plan Premium" : ""}
            className="rounded bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading === "premium" ? "Ejecutando…" : "Ejecutar tarea premium"}
            {!user.is_premium && " 🔒"}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-4 rounded border bg-gray-50 p-4 text-sm">
            <p className="mb-2 font-medium">{result.message}</p>
            <pre className="overflow-x-auto rounded bg-white p-3 text-xs">
              {JSON.stringify(result.data, null, 2)}
            </pre>
          </div>
        )}
      </section>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Actividad reciente</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-gray-500">Aún no hay actividad registrada.</p>
        ) : (
          <ul className="divide-y">
            {logs.map((log) => (
              <li key={log.id} className="flex items-start justify-between py-3 text-sm">
                <div>
                  <p className="font-medium">{log.message}</p>
                  <p className="text-xs text-gray-500">{log.action}</p>
                </div>
                <time className="text-xs text-gray-500">
                  {new Date(log.created_at).toLocaleString()}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
