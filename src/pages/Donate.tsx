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
import { CreditCard, Loader2 } from "lucide-react";
import SustainabilityDonation from "@/components/SustainabilityDonation";

interface Program {
  id: string;
  title: string;
}

const amounts = [25000, 50000, 100000, 250000, 500000, 1000000];

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);
}

// Helper: Generate Nomor Tagihan Unik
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

  const finalAmount = customAmount ? parseInt(customAmount) : amount;
  const sustainabilityFinalAmount = sustainabilityCustomAmount ? parseInt(sustainabilityCustomAmount) : (sustainabilityAmount || 0);
  const totalAmount = finalAmount + (isNaN(sustainabilityFinalAmount) ? 0 : sustainabilityFinalAmount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name || totalAmount < 10000) {
      toast({ 
        title: "Jumlah Tidak Valid", 
        description: "Mohon isi nama dan pastikan total donasi minimal Rp 10.000", 
        variant: "destructive" 
      });
      return;
    }

    setIsProcessing(true);
    const billNo = generateBillNo();

    // Cari nama program berdasarkan ID untuk dikirim ke Faspay
    const programObj = programs.find(p => p.id === selectedProgram);
    const programTitle = programObj ? programObj.title : "Donasi Umum Jakarta Mengabdi";

    try {
      // 1. Simpan Transaksi ke Database
      const { data: dbData, error: dbError } = await supabase
        .from("donations")
        .insert({
          bill_no: billNo,
          donor_name: name,
          donor_email: email || null,
          donor_phone: phone || null,
          program_id: selectedProgram || null,
          amount: totalAmount,
          message: message || null,
          payment_status: 'pending'
        })
        .select("id")
        .single();

      if (dbError) throw dbError;

      // 2. Panggil Edge Function (Sudah ditambahkan phone & program_name)
      const { data: faspayData, error: faspayError } = await supabase.functions.invoke('swift-api', {
        body: { 
          action: 'request_payment',
          bill_no: billNo,
          amount: totalAmount,
          cust_name: name,
          email: email || "donor@jakarta-mengabdi.com",
          phone: phone || "08123456789", // Kirim nomor telepon
          program_name: programTitle // Kirim nama program untuk parameter 'item'
        }
      });

      if (faspayError || !faspayData?.redirect_url) {
        throw new Error(faspayError?.message || faspayData?.response_desc || "Gagal mendapatkan link pembayaran");
      }

      // 3. Redirect ke Faspay
      toast({ title: "Berhasil", description: "Mengarahkan ke halaman pembayaran..." });
      window.location.href = faspayData.redirect_url;

    } catch (err: any) {
      console.error("Payment Process Error:", err);
      toast({ 
        title: "Gagal Proses Pembayaran", 
        description: err.message || "Terjadi kesalahan sistem", 
        variant: "destructive" 
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-foreground mb-2">Donasi <span className="text-gradient-gold">Sekarang</span></h1>
            <p className="text-muted-foreground">Setiap rupiah Anda membawa perubahan nyata bagi Jakarta</p>
          </div>

          <Card className="shadow-card">
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label>Pilih Program (opsional)</Label>
                  <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                    <SelectTrigger><SelectValue placeholder="Pilih program" /></SelectTrigger>
                    <SelectContent>
                      {programs.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Jumlah Donasi</Label>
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
                    type="number"
                    placeholder="Atau masukkan jumlah lain"
                    className="mt-2"
                    value={customAmount}
                    onChange={e => setCustomAmount(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="donor-name">Nama *</Label>
                    <Input id="donor-name" placeholder="Nama Anda" value={name} onChange={e => setName(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="donor-email">Email</Label>
                    <Input id="donor-email" type="email" placeholder="email@contoh.com" value={email} onChange={e => setEmail(e.target.value)} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="donor-phone">No. Telepon *</Label>
                  <Input id="donor-phone" placeholder="08xxxxxxxxxx" value={phone} onChange={e => setPhone(e.target.value)} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Pesan / Doa</Label>
                  <Textarea id="message" placeholder="Tulis pesan atau doa Anda..." value={message} onChange={e => setMessage(e.target.value)} rows={3} />
                </div>

                <SustainabilityDonation
                  selectedAmount={sustainabilityAmount}
                  customAmount={sustainabilityCustomAmount}
                  onAmountSelect={(val) => {
                    if (sustainabilityAmount === val) setSustainabilityAmount(null);
                    else {
                      setSustainabilityAmount(val);
                      setSustainabilityCustomAmount("");
                    }
                  }}
                  onCustomAmountChange={(val) => {
                    setSustainabilityCustomAmount(val);
                    if (parseInt(val) > 0) setSustainabilityAmount(null);
                  }}
                />

                <div className="border-t border-border pt-4">
                  <div className="flex items-center justify-between bg-primary/10 rounded-lg p-4">
                    <span className="text-base font-bold text-foreground">Total Donasi</span>
                    <span className="text-2xl font-extrabold text-primary">{formatRupiah(totalAmount)}</span>
                  </div>
                </div>

                <Button type="submit" variant="gold" className="w-full" size="lg" disabled={isProcessing}>
                  {isProcessing ? (
                    <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Memproses...</>
                  ) : (
                    <><CreditCard className="w-5 h-5 mr-2" /> Lanjutkan Pembayaran</>
                  )}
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