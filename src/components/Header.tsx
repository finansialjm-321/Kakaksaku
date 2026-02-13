import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import { Menu, X, Heart } from "lucide-react";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogoutConfirm = async () => {
    await signOut();
    setLogoutDialogOpen(false);
    setMenuOpen(false);
    navigate("/");
  };

  const navLinks = [
    { label: "Beranda", href: "/" },
    { label: "Donasi", href: "/donasi" },
    { label: "Tentang", href: "/tentang" },
    { label: "Kakasaku", href: "/kakasaku" },
  ];

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-lg border-b">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-gradient-gold flex items-center justify-center">
            <Heart className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold text-foreground">Jakarta <span className="text-gradient-gold">Mengabdi</span></span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map(l => (
            <Link key={l.href} to={l.href} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("/profile")}>Profil</Button>
              <Button variant="outline" size="sm" onClick={() => setLogoutDialogOpen(true)}>Keluar</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>Masuk</Button>
              
            </>
          )}
        </div>

        <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t bg-card px-4 py-4 space-y-3">
          {navLinks.map(l => (
            <Link key={l.href} to={l.href} className="block text-sm font-medium text-muted-foreground" onClick={() => setMenuOpen(false)}>
              {l.label}
            </Link>
          ))}
          <div className="flex gap-2 pt-2">
          {user ? (
               <>
                 <Button variant="ghost" size="sm" className="flex-1" onClick={() => { navigate("/profile"); setMenuOpen(false); }}>Profil</Button>
                 <Button variant="outline" size="sm" className="flex-1" onClick={() => { setLogoutDialogOpen(true); setMenuOpen(false); }}>Keluar</Button>
               </>
             ) : (
               <>
                 <Button variant="ghost" size="sm" className="flex-1" onClick={() => { navigate("/login"); setMenuOpen(false); }}>Masuk</Button>
                 <Button variant="gold" size="sm" className="flex-1" onClick={() => { navigate("/donate"); setMenuOpen(false); }}>Donasi</Button>
               </>
             )}
           </div>
        </div>
      )}

      <AlertDialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Konfirmasi Keluar</AlertDialogTitle>
          <AlertDialogDescription>
            Apakah kamu yakin ingin keluar dari akun?
          </AlertDialogDescription>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogoutConfirm}>
              Ya, Keluar
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
