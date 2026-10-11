import Link from "next/link";
export default async function PayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="max-w-lg mx-auto p-6">
      <h1 className="text-xl font-bold mb-2">Paiement projet</h1>
      <p className="text-slate-500 text-sm mb-4">Paiement réel à brancher (CinetPay) — backend Firebase.</p>
      <Link href={`/invest/${id}`} className="text-blue-600 text-sm">Retour projet</Link>
    </div>
  );
}
