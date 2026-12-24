import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import AuthLayout from "@/components/layout/AuthLayout";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { authService } from "@/services/auth.service";

export default function ResetPasswordPage() {
  const token = useSearchParams()[0].get("token") ?? "";
  const [password, setPassword] = useState("");
  const reset = useMutation({ mutationFn: authService.resetPassword });

  return (
    <AuthLayout title="Nouveau mot de passe" subtitle="8 caractères minimum, avec une majuscule et un chiffre.">
      {reset.isSuccess ? (
        <p className="text-sm">Votre mot de passe a été modifié.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            reset.mutate({ token, password });
          }}
        >
          <Input
            label="Nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {reset.error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">{reset.error.message}</p>
          )}
          <Button type="submit" fullWidth loading={reset.isPending} disabled={!token}>
            Enregistrer
          </Button>
        </form>
      )}
      <Link to="/login" className="mt-6 inline-block text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
        Retour à la connexion
      </Link>
    </AuthLayout>
  );
}
