import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useToast } from "@/hooks/use-toast";
import { Check, Egg, Soup, Bus, Drama, Music, Theater, Landmark, PencilLine } from "lucide-react";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import PaymentDialog from "@/components/PaymentDialog";

interface KakasakuPackage {
  id: string;
  name: string;
  amount: number;
  description: string;
  benefits: string[];
}

const iconMap: Record<string, any> = {
  "Kerak Telor": Egg,
  "Soto Betawi": Soup,
  "Bajaj": Bus,
  "Ondel-ondel": Drama,
  "Tanjidor": Music,
  "Lenong": Theater,
  "Monas Custom": Landmark,
};

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);
}

export default function Kakasaku() {
  const { user, loading: authLoading } = useAuth();
  const [packages, setPackages] = useState<KakasakuPackage[]>([]);
  const [selectedPkg, setSelectedPkg] = useState<string | null>(null);
  const [existingSub, setExistingSub] = useState<string | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [subId, setSubId] = useState<string | null>(null);
  const [customAmount, setCustomAmount] = useState<number>(0);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    supabase.from("kakasaku_packages").select("*").then(({ data }) => {
      if (data) setPackages(data as KakasakuPackage[]);
    });
  }, []);

  useEffect(() => {
    if (user) {
      supabase.from("kakasaku_subscriptions").select("package_id").eq("user_id", user.id).maybeSingle().then(({ data }) => {
        if (data) setExistingSub(data.package_id);
        else setExistingSub(null);
      });
    } else {
      setExistingSub(null);
      setSelectedPkg(null);
      setSubId(null);
    }
  }, [user]);

  const handleSelect = async (pkgId: string) => {
    if (!user) {
      toast({ title: "Silakan masuk", description: "Anda perlu login untuk berlangganan Kakasaku." });
      navigate("/login");
      return;
    }
    if (existingSub) {
      toast({ title: "Info", description: "Anda sudah memiliki paket Kakasaku aktif." });
      return;
    }
    setSelectedPkg(pkgId);

    const { data, error } = await supabase.from("kakasaku_subscriptions").insert({
      user_id: user.id,
      package_id: pkgId,
    }).select("id").single();

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setSubId(data.id);
      setShowPayment(true);
    }
  };

  const selectedPkgData = packages.find(p => p.id === selectedPkg);
  const selectedAmount = selectedPkgData?.name === "Monas Custom" ? customAmount : (selectedPkgData?.amount || 0);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Badge className="bg-gradient-gold text-primary-foreground mb-4">Donasi Bulanan</Badge>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-3">
            Kakasaku — <span className="text-gradient-gold">Kebaikan Rutin</span>
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Pilih paket donasi bulanan dan jadilah bagian dari perubahan berkelanjutan untuk Jakarta.
          </p>
          {existingSub && (
            <div className="mt-4 inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-2">
              <Check className="w-4 h-4" />
              <span className="text-sm font-medium">Anda sudah berlangganan Kakasaku</span>
            </div>
          )}
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {packages.map((pkg, i) => {
            const Icon = iconMap[pkg.name] || Landmark;
            const isSelected = existingSub === pkg.id;
            const isCustom = pkg.name === "Monas Custom";
            return (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <Card className={`shadow-card hover:shadow-card-hover transition-all duration-300 h-full flex flex-col ${isSelected ? "ring-2 ring-primary" : ""}`}>
                  <CardHeader className="text-center pb-2">
                    <div className="w-12 h-12 rounded-xl bg-gradient-gold flex items-center justify-center mx-auto mb-3">
                      <Icon className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <CardTitle className="text-lg">{pkg.name}</CardTitle>
                    {isCustom ? (
                      <div className="flex items-center gap-1 justify-center">
                        <PencilLine className="w-4 h-4 text-primary" />
                        <span className="text-lg font-extrabold text-primary">Custom</span>
                      </div>
                    ) : (
                      <div className="text-2xl font-extrabold text-primary">{formatRupiah(pkg.amount)}</div>
                    )}
                    <p className="text-xs text-muted-foreground">/bulan</p>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col justify-between space-y-4">
                    <p className="text-sm text-muted-foreground">{pkg.description}</p>
                    {isCustom && !existingSub && (
                      <Input
                        type="number"
                        placeholder="Masukkan nominal (Rp)"
                        min={1000}
                        value={customAmount || ""}
                        onChange={(e) => setCustomAmount(Number(e.target.value))}
                        className="text-center"
                      />
                    )}
                    <ul className="space-y-2">
                      {pkg.benefits.map(b => (
                        <li key={b} className="flex items-center gap-2 text-sm text-foreground">
                          <Check className="w-4 h-4 text-primary flex-shrink-0" /> {b}
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant={isSelected ? "outline" : "gold"}
                      className="w-full"
                      disabled={!!existingSub || (isCustom && customAmount < 1000)}
                      onClick={() => handleSelect(pkg.id)}
                    >
                      {isSelected ? "Paket Aktif" : "Pilih Paket"}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </main>
      <Footer />

      <PaymentDialog
        open={showPayment}
        onClose={() => setShowPayment(false)}
        amount={selectedAmount}
        type="subscription"
        referenceId={subId || ""}
        onSuccess={() => {
          setShowPayment(false);
          setExistingSub(selectedPkg);
          toast({ title: "Terima kasih!", description: "Langganan Kakasaku Anda telah aktif." });
        }}
      />
    </div>
  );
}
