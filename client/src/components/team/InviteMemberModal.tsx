import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { inviteSchema, type InviteInput } from "@/schemas/member.schema";
import { useInviteMember } from "@/hooks/useMembers";
import { USE_MOCKS } from "@/lib/axios";
import { roleLabels } from "@/lib/labels";

export default function InviteMemberModal({
  open,
  onClose,
  workspaceId,
  workspaceName,
}: {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  workspaceName: string;
}) {
  const invite = useInviteMember(workspaceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "member" },
  });

  useEffect(() => {
    if (open) {
      invite.reset();
      reset({ email: "", role: "member" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title={`Inviter dans ${workspaceName}`}>
      <form
        onSubmit={handleSubmit((v) => invite.mutate(v, { onSuccess: onClose }))}
        className="space-y-4"
        noValidate
      >
        <Input label="E-mail" type="email" placeholder="collegue@exemple.com" icon={<Mail size={16} />} error={errors.email?.message} {...register("email")} />
        <Select label="Rôle" {...register("role")}>
          {(["admin", "member", "viewer"] as const).map((r) => (
            <option key={r} value={r}>{roleLabels[r]}</option>
          ))}
        </Select>
        {USE_MOCKS && (
          <p className="text-xs text-slate-500">Mode démo : aucune invitation n’est réellement envoyée par e-mail.</p>
        )}
        {invite.error && <p role="alert" className="text-sm text-red-500">{invite.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button type="submit" loading={invite.isPending}>Inviter</Button>
        </div>
      </form>
    </Modal>
  );
}
