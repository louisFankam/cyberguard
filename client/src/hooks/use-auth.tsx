import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser, login, signup, logout, AuthUser, AuthError } from "@/lib/auth";
import { useToast } from "@/hooks/use-notification";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (userData: { email: string; password: string; name: string; company?: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: currentUser, isLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getCurrentUser,
    retry: false,
  });

  useEffect(() => {
    setUser(currentUser || null);
  }, [currentUser]);

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => login(email, password),
    onSuccess: (userData) => {
      setUser(userData);
      queryClient.setQueryData(["/api/auth/me"], userData);
      toast({ title: "Bon retour !", description: "Connexion réussie." });
    },
    onError: (error: AuthError) => {
      toast({
        title: "Échec de connexion",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    },
  });

  const signupMutation = useMutation({
    mutationFn: (userData: { email: string; password: string; name: string; company?: string }) => signup(userData),
    onSuccess: (userData) => {
      setUser(userData);
      queryClient.setQueryData(["/api/auth/me"], userData);
      toast({ title: "Compte créé !", description: "Bienvenue sur CyberGuard AI." });
    },
    onError: (error: AuthError) => {
      toast({
        title: "Échec d'inscription",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      setUser(null);
      queryClient.setQueryData(["/api/auth/me"], null);
      queryClient.clear();
      toast({ title: "Déconnecté", description: "À la prochaine fois !" });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login: async (email, password) => loginMutation.mutateAsync({ email, password }),
        signup: signupMutation.mutateAsync,
        logout: logoutMutation.mutateAsync,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
