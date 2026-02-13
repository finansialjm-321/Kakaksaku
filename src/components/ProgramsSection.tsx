import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Heart } from "lucide-react";

interface Program {
  id: string;
  title: string;
  description: string | null;
  target_amount: number;
}

interface ProgramWithStats extends Program {
  collected_amount: number;
}

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);
}

export default function ProgramsSection() {
  const [programs, setPrograms] = useState<ProgramWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const [programsRes, donationsRes] = await Promise.all([
        supabase.from("donation_programs").select("id, title, description, target_amount").limit(6),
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
      .channel("programs-section-donations")
      .on("postgres_changes", { event: "*", schema: "public", table: "donations" }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  return (
    <section id="programs" className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-3">Program Donasi <span className="text-gradient-gold">Aktif</span></h2>
          <p className="text-muted-foreground max-w-lg mx-auto">Pilih program yang ingin Anda dukung dan berikan kontribusi terbaik Anda.</p>
        </motion.div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-40 w-full rounded-none" />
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
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs.map((p, i) => {
                const pct = p.target_amount > 0 ? Math.min(100, Math.round((p.collected_amount / p.target_amount) * 100)) : 0;
                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Card className="shadow-card hover:shadow-card-hover transition-shadow duration-300 overflow-hidden group">
                      <div className="h-40 bg-gradient-navy flex items-center justify-center">
                        <Heart className="w-12 h-12 text-primary opacity-50 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <CardContent className="p-5 space-y-4">
                        <h3 className="font-bold text-lg text-foreground">{p.title}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="font-semibold text-primary">{formatRupiah(p.collected_amount)}</span>
                            <span className="text-muted-foreground">{pct}%</span>
                          </div>
                          <Progress value={pct} className="h-2" />
                          <p className="text-xs text-muted-foreground mt-1">Target: {formatRupiah(p.target_amount)}</p>
                        </div>
                        <Button variant="gold" className="w-full" onClick={() => navigate(`/donate?program=${p.id}`)}>
                          Donasi Sekarang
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
      </div>
    </section>
  );
}
