import { Link } from "react-router-dom";

export default function PaymentCancel() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center">
      <div className="rounded-xl border bg-white p-8 shadow-sm">
        <div className="mb-4 text-4xl">😕</div>
        <h1 className="mb-2 text-2xl font-bold">Pago cancelado</h1>
        <p className="mb-6 text-gray-600">
          No se ha realizado ningún cargo. Puedes volver a intentarlo cuando quieras.
        </p>
        <Link
          to="/"
          className="inline-block rounded bg-black px-5 py-2.5 text-white hover:bg-gray-800"
        >
          Volver a planes
        </Link>
      </div>
    </div>
  );
}
