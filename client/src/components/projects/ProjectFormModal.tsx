import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import ColorPicker from "@/components/ui/ColorPicker";
import MemberPicker from "@/components/ui/MemberPicker";
import { projectSchema, type ProjectInput } from "@/schemas/project.schema";
import { useCreateProject, useUpdateProject } from "@/hooks/useProjects";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { colorPresets } from "@/lib/colors";
import { projectStatusLabels } from "@/lib/labels";
import type { Project } from "@/types";

const dateInput = (iso: string) => iso.slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const emptyValues = (workspaceId = ""): ProjectInput => ({
  name: "",
  description: "",
  workspaceId,
  status: "active",
  startDate: today(),
  endDate: inDays(30),
  color: colorPresets[0],
  memberIds: [],
});

export default function ProjectFormModal({
  open,
  onClose,
  project,
  defaultWorkspaceId,
}: {
  open: boolean;
  onClose: () => void;
  project?: Project | null;
  defaultWorkspaceId?: string;
}) {
  const workspaces = useWorkspaces();
  const create = useCreateProject();
  const update = useUpdateProject();
  const mutation = project ? update : create;

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: emptyValues(),
  });

  useEffect(() => {
    if (!open) return;
    mutation.reset();
    reset(
      project
        ? {
            name: project.name,
            description: project.description ?? "",
            workspaceId: project.workspaceId,
            status: project.status,
            startDate: dateInput(project.startDate),
            endDate: dateInput(project.endDate),
            color: project.color,
            memberIds: project.memberIds,
          }
        : emptyValues(defaultWorkspaceId ?? workspaces.data?.[0]?.id ?? ""),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project, workspaces.data]);

  const workspaceId = watch("workspaceId");
  const members = workspaces.data?.find((w) => w.id === workspaceId)?.members ?? [];

  const onSubmit = (values: ProjectInput) => {
    const allowed = new Set(members.map((m) => m.user.id));
    const input = { ...values, memberIds: values.memberIds.filter((id) => allowed.has(id)) };
    const done = { onSuccess: onClose };
    if (project) update.mutate({ id: project.id, input }, done);
    else create.mutate(input, done);
  };

  return (
    <Modal open={open} onClose={onClose} title={project ? "Modifier le projet" : "Nouveau projet"}>
      <form onSubmit={handleSubmit(onSubmit)} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1" noValidate>
        <Input label="Nom du projet" placeholder="Refonte du site" error={errors.name?.message} {...register("name")} />
        <Textarea label="Description" error={errors.description?.message} {...register("description")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Workspace" error={errors.workspaceId?.message} {...register("workspaceId")}>
            <option value="">Choisir…</option>
            {workspaces.data?.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </Select>
          <Select label="Statut" {...register("status")}>
            {Object.entries(projectStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
          <Input label="Début" type="date" error={errors.startDate?.message} {...register("startDate")} />
          <Input label="Fin" type="date" error={errors.endDate?.message} {...register("endDate")} />
        </div>

        <Controller
          control={control}
          name="memberIds"
          render={({ field }) => (
            <MemberPicker
              label="Membres"
              users={members.map((m) => m.user)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />

        <Controller
          control={control}
          name="color"
          render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
        />
        {mutation.error && <p role="alert" className="text-sm text-red-500">{mutation.error.message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button type="submit" loading={mutation.isPending}>{project ? "Enregistrer" : "Créer"}</Button>
        </div>
      </form>
    </Modal>
  );
}
