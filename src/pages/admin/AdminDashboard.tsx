import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Users, 
  TrendingUp, 
  ShieldCheck, 
  Mail, 
  Phone, 
  Search,
  Download,
  Filter
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function AdminDashboard() {
  const [donors, setDonors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAdminData = async () => {
      // 1. Cek sesi login
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      // 2. Verifikasi Role Admin
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role !== 'admin') {
        // Jika bukan admin, tendang ke dashboard donatur
        navigate("/kakasaku/dashboard");
        return;
      }

      // 3. Ambil data seluruh donatur dari tabel profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (data) {
        setDonors(data);
      }
      setLoading(false);
    };

    fetchAdminData();
  }, [navigate]);

  // Fungsi Filter Pencarian
  const filteredDonors = donors.filter(donor => 
    donor.nama_lengkap?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    donor.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return null;

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <Header />
      
      <main className="container mx-auto pt-32 pb-20 px-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-black tracking-tight">Panel Admin <span className="text-gold">Jakarta Mengabdi</span></h1>
            <p className="text-muted-foreground">Kelola data donatur dan pantau perkembangan program Kakaksaku.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-xl font-bold">
              <Download className="w-4 h-4 mr-2" /> Ekspor Data
            </Button>
          </div>
        </div>

        {/* STATS OVERVIEW */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <Card className="border-none shadow-sm rounded-3xl bg-white">
            <CardContent className="p-8 flex items-center gap-6">
              <div className="bg-primary/10 p-4 rounded-2xl text-primary"><Users className="w-6 h-6" /></div>
              <div>
                <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Total Donatur</p>
                <h3 className="text-3xl font-black">{donors.length}</h3>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-none shadow-sm rounded-3xl bg-white">
            <CardContent className="p-8 flex items-center gap-6">
              <div className="bg-gold/10 p-4 rounded-2xl text-gold"><TrendingUp className="w-6 h-6" /></div>
              <div>
                <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Target Aktif</p>
                <h3 className="text-3xl font-black">1.000</h3>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-3xl bg-white">
            <CardContent className="p-8 flex items-center gap-6">
              <div className="bg-green-50 p-4 rounded-2xl text-green-600"><ShieldCheck className="w-6 h-6" /></div>
              <div>
                <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Verifikasi</p>
                <h3 className="text-3xl font-black">100%</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* TABEL DATA DONATUR */}
        <Card className="rounded-[2.5rem] border-none shadow-xl bg-white overflow-hidden">
          <CardHeader className="p-8 border-b border-muted/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle className="text-xl font-bold">Daftar Anggota Kakaksaku</CardTitle>
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative">
                <Input 
                  placeholder="Cari nama atau email..." 
                  className="pl-10 rounded-xl w-full md:w-64 border-muted"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              </div>
              <Button variant="ghost" size="icon" className="rounded-xl border border-muted"><Filter className="w-4 h-4" /></Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="font-black px-8 py-5">Nama Lengkap</TableHead>
                    <TableHead className="font-black">Email</TableHead>
                    <TableHead className="font-black">Nomor WhatsApp</TableHead>
                    <TableHead className="font-black">Role</TableHead>
                    <TableHead className="font-black pr-8">Tanggal Bergabung</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDonors.length > 0 ? (
                    filteredDonors.map((donor) => (
                      <TableRow key={donor.id} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="font-bold px-8 py-6">{donor.nama_lengkap}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Mail className="w-3.5 h-3.5" />
                            {donor.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="w-3.5 h-3.5" />
                            {donor.no_wa}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                            donor.role === 'admin' 
                              ? 'bg-red-100 text-red-600' 
                              : 'bg-gold/10 text-gold'
                          }`}>
                            {donor.role}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm pr-8">
                          {new Date(donor.created_at).toLocaleDateString('id-ID', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-20 text-muted-foreground italic">
                        Tidak ada data donatur yang ditemukan.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}