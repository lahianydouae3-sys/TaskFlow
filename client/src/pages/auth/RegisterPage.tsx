import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { Lock, Mail, User } from "lucide-react";
import AuthLayout from "@/components/layout/AuthLayout";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { registerSchema, type RegisterInput } from "@/schemas/auth.schema";
import { useRegister } from "@/hooks/useAuth";

export default function RegisterPage() {
  const registerUser = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Lancez votre premier projet en quelques secondes."
    >
      <form
        onSubmit={handleSubmit((values) => registerUser.mutate(values))}
        className="space-y-4"
        noValidate
      >
        <Input
          label="Nom complet"
          placeholder="Sara Benali"
          autoComplete="name"
          icon={<User size={16} />}
          error={errors.name?.message}
          {...register("name")}
        />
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
          placeholder="8 caractères minimum"
          autoComplete="new-password"
          icon={<Lock size={16} />}
          error={errors.password?.message}
          {...register("password")}
        />
        <Input
          label="Confirmer le mot de passe"
          type="password"
          placeholder="Répétez le mot de passe"
          autoComplete="new-password"
          icon={<Lock size={16} />}
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        {registerUser.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {registerUser.error.message}
          </p>
        )}

        <Button type="submit" fullWidth loading={registerUser.isPending}>
          Créer mon compte
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Déjà inscrit ?{" "}
        <Link to="/login" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
