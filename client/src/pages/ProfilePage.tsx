import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Lock } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { passwordSchema, profileSchema, type PasswordInput, type ProfileInput } from "@/schemas/profile.schema";
import { useChangePassword, useUpdateProfile } from "@/hooks/useUser";
import { useAuthStore } from "@/store/auth.store";

const card = "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950";
const successBox = "rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300";
const errorBox = "rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400";

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user)!;
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();

  const profileForm = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, jobTitle: user.jobTitle ?? "" },
  });
  const passwordForm = useForm<PasswordInput>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (changePassword.isSuccess) passwordForm.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changePassword.isSuccess]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profil</h1>
        <p className="mt-1 text-sm text-slate-500">Vos informations personnelles et votre sécurité.</p>
      </div>

      <section className={`${card} flex items-center gap-4`}>
        <Avatar name={user.name} size={72} />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{user.name}</p>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
          <p className="mt-1 text-xs text-slate-400">
            Membre depuis {format(parseISO(user.createdAt), "MMMM yyyy", { locale: fr })} · avatar généré à partir de vos initiales
          </p>
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-4 font-semibold">Informations</h2>
        <form
          onSubmit={profileForm.handleSubmit((v) => updateProfile.mutate(v))}
          className="space-y-4"
          noValidate
        >
          <Input label="Nom complet" error={profileForm.formState.errors.name?.message} {...profileForm.register("name")} />
          <Input label="Poste" placeholder="Développeur front-end" error={profileForm.formState.errors.jobTitle?.message} {...profileForm.register("jobTitle")} />
          <Input label="E-mail" value={user.email} disabled readOnly />
          {updateProfile.isSuccess && <p className={successBox}>Profil mis à jour.</p>}
          {updateProfile.error && <p role="alert" className={errorBox}>{updateProfile.error.message}</p>}
          <Button type="submit" loading={updateProfile.isPending}>Enregistrer</Button>
        </form>
      </section>

      <section className={card}>
        <h2 className="mb-4 font-semibold">Changer le mot de passe</h2>
        <form
          onSubmit={passwordForm.handleSubmit((v) => changePassword.mutate(v))}
          className="space-y-4"
          noValidate
        >
          <Input label="Mot de passe actuel" type="password" autoComplete="current-password" icon={<Lock size={16} />} error={passwordForm.formState.errors.currentPassword?.message} {...passwordForm.register("currentPassword")} />
          <Input label="Nouveau mot de passe" type="password" autoComplete="new-password" icon={<Lock size={16} />} error={passwordForm.formState.errors.newPassword?.message} {...passwordForm.register("newPassword")} />
          <Input label="Confirmer le nouveau mot de passe" type="password" autoComplete="new-password" icon={<Lock size={16} />} error={passwordForm.formState.errors.confirmPassword?.message} {...passwordForm.register("confirmPassword")} />
          {changePassword.isSuccess && <p className={successBox}>Mot de passe modifié.</p>}
          {changePassword.error && <p role="alert" className={errorBox}>{changePassword.error.message}</p>}
          <Button type="submit" loading={changePassword.isPending}>Modifier le mot de passe</Button>
        </form>
      </section>
    </div>
  );
}
