"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { deleteTariff } from "@/app/admin/actions";
import {
  ConfirmActionDialog,
  RowActionsMenu,
} from "@/components/admin/row-actions";
import type { CityOption } from "@/lib/cities";

import { TariffFormDialog, type TariffFormData } from "./tariff-form-dialog";

export function TariffRowActions({
  tariff,
  cities,
}: {
  tariff: TariffFormData;
  cities: CityOption[];
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <RowActionsMenu
        actions={[
          {
            label: "Редагувати",
            icon: Pencil,
            onSelect: () => setEditOpen(true),
          },
          {
            label: "Видалити",
            icon: Trash2,
            variant: "destructive",
            onSelect: () => setDeleteOpen(true),
          },
        ]}
      />

      <TariffFormDialog
        cities={cities}
        tariff={tariff}
        open={editOpen}
        onOpenChange={setEditOpen}
        hideTrigger
      />

      <ConfirmActionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Видалити тариф «${tariff.name}»?`}
        description="Тариф, який використовується водіями або замовленнями, видалити неможливо."
        confirmLabel="Видалити тариф"
        pendingLabel="Видаляємо…"
        destructive
        action={() => deleteTariff(tariff.id)}
      />
    </>
  );
}
