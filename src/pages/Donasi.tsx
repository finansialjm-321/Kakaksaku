import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Heart } from "lucide-react";

interface Program {
  id: string;
  title: string;
  description: string | null;
  target_amount: number;
  image_url: string | null;
}

interface ProgramWithStats extends Program {
  collected_amount: number;
}

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);
}

export default function Donasi() {
  const [programs, setPrograms] = useState<ProgramWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const [programsRes, donationsRes] = await Promise.all([
        supabase.from("donation_programs").select("id, title, description, target_amount, image_url"),
        supabase.from("donations").select("program_id, amount").eq("payment_status", "paid"),
      ]);

      if (programsRes.error || donationsRes.error) {
        setError(true);
        return;
      }

      const totals: Record<string, number> = {};
      (donationsRes.data || []).forEach((d) => {
        if (d.program_id) {
          totals[d.program_id] = (totals[d.program_id] || 0) + d.amount;
        }
      });

      setPrograms(
        (programsRes.data || []).map((p) => ({
          ...p,
          collected_amount: totals[p.id] || 0,
        }))
      );
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel("donasi-page-donations")
      .on("postgres_changes", { event: "*", schema: "public", table: "donations" }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-3">
            Program <span className="text-gradient-gold">Donasi</span>
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Pilih program yang ingin Anda dukung dan berikan kontribusi terbaik Anda untuk Jakarta.
          </p>
        </motion.div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-44 w-full rounded-none" />
                <CardContent className="p-5 space-y-4">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <p className="text-center text-muted-foreground py-12">Data sedang tidak tersedia.</p>
        ) : programs.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">Belum ada program donasi yang tersedia.</p>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs.map((p, i) => {
                const pct = p.target_amount > 0 ? Math.min(100, Math.round((p.collected_amount / p.target_amount) * 100)) : 0;
                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Card className="shadow-card hover:shadow-card-hover transition-shadow duration-300 overflow-hidden group cursor-pointer"
                      onClick={() => navigate(`/donate?program=${p.id}`)}
                    >
                      <div className="h-44 bg-gradient-navy flex items-center justify-center overflow-hidden">
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <Heart className="w-14 h-14 text-primary opacity-50 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                      <CardContent className="p-5 space-y-4">
                        <h2 className="font-bold text-lg text-foreground">{p.title}</h2>
                        <p className="text-sm text-muted-foreground line-clamp-2">{p.description || "Program donasi Jakarta Mengabdi"}</p>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="font-semibold text-primary">{formatRupiah(p.collected_amount)}</span>
                            <span className="text-muted-foreground">{pct}%</span>
                          </div>
                          <Progress value={pct} className="h-2" />
                          <p className="text-xs text-muted-foreground mt-1">Target: {formatRupiah(p.target_amount)}</p>
                        </div>
                        <Button
                          variant="gold"
                          className="w-full"
                          onClick={(e) => { e.stopPropagation(); navigate(`/donate?program=${p.id}`); }}
                        >
                          <Heart className="w-4 h-4" /> Donasi Sekarang
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
            <p className="text-center text-xs text-muted-foreground mt-8">Data diperbarui otomatis berdasarkan transaksi terbaru.</p>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
