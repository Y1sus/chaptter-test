import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PaymentSuccess() {
  const { user, refresh } = useAuth();
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    let attempts = 0;
    const maxAttempts = 10;

    const tick = async () => {
      await refresh();
      attempts += 1;
      if (attempts >= maxAttempts) {
        setPolling(false);
        clearInterval(interval);
      }
    };

    const interval = setInterval(() => {
      if (user?.is_premium) {
        setPolling(false);
        clearInterval(interval);
        return;
      }
      tick();
    }, 1500);

    return () => clearInterval(interval);
  }, [user?.is_premium, refresh]);

  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center">
      <div className="rounded-xl border bg-white p-8 shadow-sm">
        {user?.is_premium ? (
          <>
            <div className="mb-4 text-5xl">🎉</div>
            <h1 className="mb-2 text-2xl font-bold">¡Pago confirmado!</h1>
            <p className="mb-6 text-gray-600">
              Tu cuenta ya es <strong>Premium</strong>. Disfruta de todas las funciones.
            </p>
            <Link
              to="/dashboard"
              className="inline-block rounded bg-black px-5 py-2.5 text-white hover:bg-gray-800"
            >
              Ir al dashboard
            </Link>
          </>
        ) : polling ? (
          <>
            <div className="mb-4 text-3xl">⏳</div>
            <h1 className="mb-2 text-xl font-semibold">Procesando tu pago…</h1>
            <p className="text-sm text-gray-600">
              Estamos esperando la confirmación del webhook de Stripe. Esto puede tardar unos
              segundos.
            </p>
          </>
        ) : (
          <>
            <h1 className="mb-2 text-xl font-semibold">Pago recibido</h1>
            <p className="mb-4 text-sm text-gray-600">
              Aún no se ha actualizado tu estado. Verifica que el webhook de Stripe esté
              corriendo (revisa el README) y refresca la página.
            </p>
            <button
              onClick={() => refresh()}
              className="rounded bg-black px-4 py-2 text-sm text-white hover:bg-gray-800"
            >
              Refrescar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
