import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Pricing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpgrade = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post<{ checkout_url: string }>(
        "/api/stripe/create-checkout-session",
      );
      window.location.href = data.checkout_url;
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? "No se pudo iniciar el pago");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <header className="mb-12 text-center">
        <h1 className="mb-3 text-4xl font-bold tracking-tight">Lleva tu cuenta al siguiente nivel</h1>
        <p className="text-lg text-gray-600">
          Plan único Premium con acceso completo a las funciones avanzadas.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <PlanCard
          name="Free"
          price="$0"
          features={["Acceso al dashboard", "Tarea básica", "Historial de actividad"]}
          cta="Tu plan actual"
          disabled
        />
        <PlanCard
          name="Premium"
          price="$9.99"
          highlight
          features={[
            "Todo lo del plan Free",
            "Acceso a la tarea premium",
            "Insights y métricas avanzadas",
            "Soporte prioritario",
          ]}
          cta={user?.is_premium ? "Ya eres Premium" : loading ? "Redirigiendo…" : "Hacerme Premium"}
          onClick={handleUpgrade}
          disabled={user?.is_premium || loading}
        />
      </div>

      {error && <p className="mt-6 text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}

function PlanCard({
  name,
  price,
  features,
  cta,
  highlight,
  disabled,
  onClick,
}: {
  name: string;
  price: string;
  features: string[];
  cta: string;
  highlight?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      className={`rounded-xl border bg-white p-8 shadow-sm ${
        highlight ? "border-black ring-2 ring-black/10" : ""
      }`}
    >
      <h2 className="mb-2 text-xl font-semibold">{name}</h2>
      <p className="mb-6 text-3xl font-bold">
        {price}
        <span className="text-sm font-normal text-gray-500">/mes</span>
      </p>
      <ul className="mb-8 space-y-2 text-sm text-gray-700">
        {features.map((f) => (
          <li key={f}>✓ {f}</li>
        ))}
      </ul>
      <button
        onClick={onClick}
        disabled={disabled}
        className={`w-full rounded py-2.5 font-medium transition ${
          highlight
            ? "bg-black text-white hover:bg-gray-800"
            : "bg-gray-100 text-gray-600"
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        {cta}
      </button>
    </div>
  );
}
