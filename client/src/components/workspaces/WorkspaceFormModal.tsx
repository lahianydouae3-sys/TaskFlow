import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import ColorPicker from "@/components/ui/ColorPicker";
import { workspaceSchema, type WorkspaceInput } from "@/schemas/workspace.schema";
import { useCreateWorkspace, useUpdateWorkspace } from "@/hooks/useWorkspaces";
import { colorPresets } from "@/lib/colors";
import type { Workspace } from "@/types";

export default function WorkspaceFormModal({
  open,
  onClose,
  workspace,
}: {
  open: boolean;
  onClose: () => void;
  workspace?: Workspace | null;
}) {
  const create = useCreateWorkspace();
  const update = useUpdateWorkspace();
  const mutation = workspace ? update : create;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WorkspaceInput>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: { name: "", description: "", color: colorPresets[0] },
  });

  useEffect(() => {
    if (!open) return;
    mutation.reset();
    reset(
      workspace
        ? { name: workspace.name, description: workspace.description ?? "", color: workspace.color }
        : { name: "", description: "", color: colorPresets[0] },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, workspace]);

  const onSubmit = (values: WorkspaceInput) => {
    const done = { onSuccess: onClose };
    if (workspace) update.mutate({ id: workspace.id, input: values }, done);
    else create.mutate(values, done);
  };

  return (
    <Modal open={open} onClose={onClose} title={workspace ? "Modifier le workspace" : "Nouveau workspace"}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Nom" placeholder="Agence Atlas" error={errors.name?.message} {...register("name")} />
        <Textarea label="Description" placeholder="À quoi sert cet espace ?" error={errors.description?.message} {...register("description")} />
        <Controller
          control={control}
          name="color"
          render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
        />
        {mutation.error && <p role="alert" className="text-sm text-red-500">{mutation.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button type="submit" loading={mutation.isPending}>{workspace ? "Enregistrer" : "Créer"}</Button>
        </div>
      </form>
    </Modal>
  );
}
