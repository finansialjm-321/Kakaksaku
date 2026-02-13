import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Status() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<"loading" | "paid" | "pending" | "failed">("loading");
  const [details, setDetails] = useState<any>(null);
  const navigate = useNavigate();
  
  // Ambil bill_no dari URL (Faspay biasanya mengirim balik bill_no)
  const billNo = searchParams.get("bill_no");

  useEffect(() => {
    if (!billNo) {
      setStatus("failed");
      return;
    }

    const checkStatus = async () => {
      const { data, error } = await supabase
        .from("donations")
        .select("*")
        .eq("bill_no", billNo)
        .single();

      if (error || !data) {
        setStatus("failed");
      } else {
        setDetails(data);
        setStatus(data.payment_status as any);
      }
    };

    checkStatus();

    // Opsional: Realtime update jika status berubah saat user di halaman ini
    const channel = supabase
      .channel("status-update")
      .on("postgres_changes", { 
        event: "UPDATE", 
        schema: "public", 
        table: "donations",
        filter: `bill_no=eq.${billNo}` 
      }, (payload) => {
        setDetails(payload.new);
        setStatus(payload.new.payment_status);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [billNo]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-20 flex justify-center">
        <Card className="w-full max-w-md shadow-card">
          <CardContent className="pt-10 pb-10 text-center space-y-6">
            {status === "loading" && (
              <div className="flex flex-col items-center space-y-4">
                <Loader2 className="w-16 h-16 text-primary animate-spin" />
                <p className="text-muted-foreground">Mengecek status pembayaran Anda...</p>
              </div>
            )}

            {status === "paid" && (
              <div className="space-y-4">
                <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto" />
                <CardTitle className="text-2xl font-bold">Donasi Berhasil!</CardTitle>
                <p className="text-muted-foreground">
                  Terima kasih, <strong>{details?.donor_name}</strong>. Donasi Anda sebesar 
                  <span className="text-primary font-bold"> Rp {details?.amount?.toLocaleString()}</span> telah kami terima.
                </p>
              </div>
            )}

            {status === "pending" && (
              <div className="space-y-4">
                <Clock className="w-20 h-20 text-yellow-500 mx-auto" />
                <CardTitle className="text-2xl font-bold">Menunggu Pembayaran</CardTitle>
                <p className="text-muted-foreground">
                  Silakan selesaikan pembayaran Anda sesuai instruksi di halaman sebelumnya.
                </p>
              </div>
            )}

            {(status === "failed") && (
              <div className="space-y-4">
                <XCircle className="w-20 h-20 text-destructive mx-auto" />
                <CardTitle className="text-2xl font-bold">Pembayaran Gagal</CardTitle>
                <p className="text-muted-foreground">Mohon maaf, transaksi Anda tidak dapat diproses atau dibatalkan.</p>
              </div>
            )}

            <div className="pt-6">
              <Button variant="gold" className="w-full" onClick={() => navigate("/")}>
                Kembali ke Beranda
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}