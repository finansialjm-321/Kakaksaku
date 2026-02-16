import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Heart, 
  Wallet, 
  Calendar, 
  LogOut, 
  CheckCircle2, 
  History, 
  MessageCircle,
  ArrowRight
} from "lucide-react";

export default function KakasakuDashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      // 1. Cek apakah user sudah login
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate("/login");
        return;
      }

      // 2. Ambil data profil dari tabel profiles
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data) {
        setProfile(data);
      }
      setLoading(false);
    };

    fetchProfile();
  }, [navigate]);

  // FUNGSI KHUSUS: Keluar akun dan kembali ke Beranda
  const handleExitToHome = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  if (loading) return null;

  return (
    <div className="min-h-screen bg-[#FDFCFB]">
      <Header />
      
      <main className="container mx-auto pt-32 pb-20 px-4">
        {/* 1. SECTION: HEADER DASHBOARD */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-[#1A1A1A]">
              Selamat Datang, <span className="text-gold">{profile?.nama_lengkap}</span>! 👋
            </h1>
            <p className="text-muted-foreground mt-1">
              Terima kasih telah menjadi bagian dari perubahan untuk Jakarta.
            </p>
          </div>
          
          <Button 
            variant="outline" 
            onClick={handleExitToHome}
            className="rounded-2xl border-red-200 hover:bg-red-50 text-red-600 font-bold py-7 px-6 shadow-sm transition-all"
          >
            <LogOut className="w-4 h-4 mr-2" /> 
            Keluar & Ke Beranda
          </Button>
        </div>

        {/* 2. SECTION: STATS RINGKASAN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <Card className="border-none shadow-sm rounded-[2rem] bg-white">
            <CardContent className="p-8 flex items-center gap-6">
              <div className="bg-gold/10 p-4 rounded-2xl text-gold">
                <Heart className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Program Aktif</p>
                <h3 className="text-xl font-bold">Kakaksaku Rutin</h3>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-[2rem] bg-white">
            <CardContent className="p-8 flex items-center gap-6">
              <div className="bg-green-50 p-4 rounded-2xl text-green-600">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Total Donasi</p>
                <h3 className="text-xl font-bold">Rp 0</h3>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-[2rem] bg-white">
            <CardContent className="p-8 flex items-center gap-6">
              <div className="bg-blue-50 p-4 rounded-2xl text-blue-600">
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Status Akun</p>
                <h3 className="text-xl font-bold capitalize">{profile?.role}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 3. KONTEN UTAMA: PAKET & RIWAYAT */}
          <div className="lg:col-span-2 space-y-8">
            <Card className="rounded-[2.5rem] border-none shadow-sm bg-white p-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg font-bold">
                  <CheckCircle2 className="text-gold w-5 h-5" />
                  Pilih Paket Kakaksaku
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center py-10">
                <p className="text-muted-foreground mb-8">
                  Anda belum memilih paket donasi rutin. Ayo mulai kontribusi bulanan Anda untuk Jakarta.
                </p>
                <Button variant="gold" className="px-12 py-7 text-lg font-bold rounded-2xl group shadow-lg shadow-gold/20">
                  Pilih Paket Sekarang
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-2 transition-transform" />
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-[2.5rem] border-none shadow-sm bg-white p-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg font-bold">
                  <History className="text-muted-foreground w-5 h-5" />
                  Riwayat Donasi
                </CardTitle>
              </CardHeader>
              <CardContent className="py-12 text-center text-muted-foreground italic">
                Belum ada riwayat transaksi yang ditemukan.
              </CardContent>
            </Card>
          </div>

          {/* 4. SIDEBAR: BANTUAN & PROFIL */}
          <div className="space-y-6">
            {/* BAGIAN BUTUH BANTUAN (Kontras Diperbaiki) */}
            <Card className="rounded-[2rem] border-none bg-gold text-white shadow-xl shadow-gold/20">
              <CardContent className="pt-8 px-8 pb-8">
                <h4 className="font-black text-xl mb-3 flex items-center gap-2">
                  <MessageCircle className="w-6 h-6" /> 
                  Butuh Bantuan?
                </h4>
                <p className="text-white/90 text-sm mb-8 leading-relaxed">
                  Hubungi admin melalui WhatsApp untuk pertanyaan seputar laporan penggunaan dana atau perubahan data profil.
                </p>
                <Button className="w-full bg-white text-gold hover:bg-white/90 font-black rounded-2xl py-7 shadow-lg transition-transform hover:scale-[1.02]">
                  Chat Admin Sekarang
                </Button>
              </CardContent>
            </Card>

            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-border/50">
              <h4 className="font-bold text-lg mb-6 border-b pb-4">Data Profil</h4>
              <div className="space-y-6">
                <div>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Email Terdaftar</p>
                  <p className="font-bold text-sm text-[#1A1A1A]">{profile?.email}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Nomor WhatsApp</p>
                  <p className="font-bold text-sm text-[#1A1A1A]">{profile?.no_wa}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Bergabung Sejak</p>
                  <p className="font-bold text-sm text-[#1A1A1A]">
                    {profile ? new Date(profile.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}