import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, Loader2, AlertCircle } from "lucide-react";
import SustainabilityDonation from "@/components/SustainabilityDonation";

interface Program {
  id: string;
  title: string;
}

const amounts = [25000, 50000, 100000, 250000, 500000, 1000000];

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);
}

function generateBillNo() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
  return `DON-${dateStr}-${random}`;
}

export default function Donate() {
  const [searchParams] = useSearchParams();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedProgram, setSelectedProgram] = useState(searchParams.get("program") || "");
  const [amount, setAmount] = useState(100000);
  const [customAmount, setCustomAmount] = useState("");
  const [sustainabilityAmount, setSustainabilityAmount] = useState<number | null>(null);
  const [sustainabilityCustomAmount, setSustainabilityCustomAmount] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.from("donation_programs").select("id, title").then(({ data }) => {
      if (data) setPrograms(data);
    });
  }, []);

  const sanitizeNumericInput = (val: string) => {
    return val.replace(/\D/g, "").replace(/^0+/, "");
  };

  const finalAmount = customAmount ? parseInt(customAmount) : amount;
  const sustainabilityFinalAmount = sustainabilityCustomAmount ? parseInt(sustainabilityCustomAmount) : (sustainabilityAmount || 0);
  const totalAmount = (isNaN(finalAmount) ? 0 : finalAmount) + (isNaN(sustainabilityFinalAmount) ? 0 : sustainabilityFinalAmount);

  // --- LOGIKA VALIDASI MINIMAL ---
  const isSustainabilityInvalid = sustainabilityFinalAmount > 0 && sustainabilityFinalAmount < 2000;
  const isTotalInvalid = totalAmount < 10000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validasi Akhir sebelum kirim
    if (isTotalInvalid) {
      toast({ title: "Donasi Kurang", description: "Total donasi minimal Rp 10.000", variant: "destructive" });
      return;
    }
    if (isSustainabilityInvalid) {
      toast({ title: "Opsi Tambahan Kurang", description: "Donasi keberlanjutan minimal Rp 2.000", variant: "destructive" });
      return;
    }

    setIsProcessing(true);
    const billNo = generateBillNo();
    const programObj = programs.find(p => p.id === selectedProgram);
    const programTitle = programObj ? programObj.title : "Donasi Umum";

    try {
      const { error: dbError } = await supabase
        .from("donations")
        .insert({
          bill_no: billNo,
          donor_name: name.trim(),
          donor_email: email.trim() || null,
          donor_phone: phone.trim() || null,
          program_id: selectedProgram || null,
          amount: totalAmount,
          message: message.trim() || null,
          payment_status: 'pending'
        });

      if (dbError) throw dbError;

      const { data: faspayData, error: faspayError } = await supabase.functions.invoke('swift-api', {
        body: { 
          action: 'request_payment',
          bill_no: billNo,
          amount: totalAmount,
          cust_name: name.trim(),
          email: email.trim() || "donor@jakarta-mengabdi.com",
          phone: phone.trim() || "08123456789",
          program_name: programTitle
        }
      });

      if (faspayError || !faspayData?.redirect_url) {
        throw new Error(faspayError?.message || faspayData?.response_desc || "Gagal mendapatkan link pembayaran");
      }

      window.location.href = faspayData.redirect_url;

    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <Card className="shadow-card border-t-4 border-t-gold">
            <CardContent className="p-6 space-y-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Bagian Program & Nominal Utama */}
                <div className="space-y-4">
                  <Label>Pilih Program & Nominal</Label>
                  <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                    <SelectTrigger><SelectValue placeholder="Pilih program" /></SelectTrigger>
                    <SelectContent>
                      {programs.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {amounts.map(a => (
                      <Button
                        key={a}
                        type="button"
                        variant={amount === a && !customAmount ? "gold" : "outline"}
                        size="sm"
                        onClick={() => { setAmount(a); setCustomAmount(""); }}
                      >
                        {formatRupiah(a)}
                      </Button>
                    ))}
                  </div>
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="Atau masukkan jumlah lain"
                    value={customAmount}
                    onChange={e => setCustomAmount(sanitizeNumericInput(e.target.value))}
                  />
                </div>

                {/* Data Diri */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="donor-name">Nama Lengkap *</Label>
                    <Input id="donor-name" value={name} onChange={e => setName(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="donor-phone">No. WhatsApp *</Label>
                    <Input id="donor-phone" value={phone} onChange={e => setPhone(sanitizeNumericInput(e.target.value))} required />
                  </div>
                </div>

                {/* Donasi Keberlanjutan */}
                <div className="bg-muted/30 p-4 rounded-lg border border-border/50">
                  <SustainabilityDonation
                    selectedAmount={sustainabilityAmount}
                    customAmount={sustainabilityCustomAmount}
                    onAmountSelect={(val) => {
                      if (sustainabilityAmount === val) setSustainabilityAmount(null);
                      else { setSustainabilityAmount(val); setSustainabilityCustomAmount(""); }
                    }}
                    onCustomAmountChange={(val) => {
                      const cleanVal = sanitizeNumericInput(val);
                      setSustainabilityCustomAmount(cleanVal);
                      if (parseInt(cleanVal) > 0) setSustainabilityAmount(null);
                    }}
                  />
                  {isSustainabilityInvalid && (
                    <div className="flex items-center gap-2 mt-2 text-red-500 text-xs font-medium animate-pulse">
                      <AlertCircle className="w-3 h-3" />
                      Minimal donasi keberlanjutan adalah Rp 2.000
                    </div>
                  )}
                </div>

                {/* Total & Summary */}
                <div className="pt-4 border-t border-border">
                  <div className="flex items-center justify-between bg-primary/5 p-4 rounded-lg">
                    <span className="font-bold text-foreground">Total Pembayaran</span>
                    <span className="text-2xl font-extrabold text-primary">{formatRupiah(totalAmount)}</span>
                  </div>
                  {isTotalInvalid && (
                    <p className="text-red-500 text-xs mt-2 italic font-medium">Total donasi keseluruhan harus minimal Rp 10.000.</p>
                  )}
                </div>

                <Button 
                  type="submit" 
                  variant="gold" 
                  className="w-full" 
                  size="lg" 
                  disabled={isProcessing || isTotalInvalid || isSustainabilityInvalid}
                >
                  {isProcessing ? <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Memproses...</> : <><CreditCard className="w-5 h-5 mr-2" /> Bayar Sekarang</>}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}