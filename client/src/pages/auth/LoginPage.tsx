import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import AuthLayout from "@/components/layout/AuthLayout";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { loginSchema, type LoginInput } from "@/schemas/auth.schema";
import { useLogin } from "@/hooks/useAuth";
import { USE_MOCKS } from "@/lib/axios";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/mocks/users";

export default function LoginPage() {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  return (
    <AuthLayout
      title="Bon retour 👋"
      subtitle="Connectez-vous pour accéder à vos projets."
    >
      <form
        onSubmit={handleSubmit((values) => login.mutate(values))}
        className="space-y-4"
        noValidate
      >
        <Input
          label="E-mail"
          type="email"
          placeholder="vous@exemple.com"
          autoComplete="email"
          icon={<Mail size={16} />}
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label="Mot de passe"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          icon={<Lock size={16} />}
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="text-right">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Mot de passe oublié ?
          </Link>
        </div>

        {login.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {login.error.message}
          </p>
        )}

        <Button type="submit" fullWidth loading={login.isPending}>
          Se connecter
        </Button>
      </form>

      {USE_MOCKS && (
        <p className="mt-4 text-center text-xs text-slate-500">
          Compte démo : <b>{DEMO_EMAIL}</b> / <b>{DEMO_PASSWORD}</b>
        </p>
      )}

      <p className="mt-6 text-center text-sm text-slate-500">
        Pas encore de compte ?{" "}
        <Link to="/register" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
}
