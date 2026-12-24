import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import AuthLayout from "@/components/layout/AuthLayout";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/schemas/auth.schema";
import { useForgotPassword } from "@/hooks/useAuth";
import { USE_MOCKS } from "@/lib/axios";

export default function ForgotPasswordPage() {
  const forgot = useForgotPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Saisissez votre e-mail pour recevoir un lien de réinitialisation."
    >
      {forgot.isSuccess ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 size={18} /> Demande envoyée
          </div>
          <p className="mt-2">
            {USE_MOCKS
              ? "Mode démo : aucun e-mail n’est réellement envoyé."
              : "Si un compte existe avec cet e-mail, vous recevrez un lien de réinitialisation."}
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit((values) => forgot.mutate(values))}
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
          {forgot.error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {forgot.error.message}
            </p>
          )}
          <Button type="submit" fullWidth loading={forgot.isPending}>
            Envoyer le lien
          </Button>
        </form>
      )}

      <Link
        to="/login"
        className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        <ArrowLeft size={16} /> Retour à la connexion
      </Link>
    </AuthLayout>
  );
}
