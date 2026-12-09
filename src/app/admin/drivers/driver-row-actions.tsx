"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { deleteDriver } from "@/app/admin/actions";
import {
  ConfirmActionDialog,
  RowActionsMenu,
} from "@/components/admin/row-actions";
import type { CityOption } from "@/lib/cities";

import {
  DriverFormDialog,
  type DriverFormData,
  type TariffOption,
} from "./driver-form-dialog";

export function DriverRowActions({
  driver,
  cities,
  tariffs,
}: {
  driver: DriverFormData;
  cities: CityOption[];
  tariffs: TariffOption[];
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

      <DriverFormDialog
        cities={cities}
        tariffs={tariffs}
        driver={driver}
        open={editOpen}
        onOpenChange={setEditOpen}
        hideTrigger
      />

      <ConfirmActionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Видалити водія ${driver.name}?`}
        description="Водія з активним замовленням видалити неможливо. Обліковий запис і поїздки буде видалено."
        confirmLabel="Видалити водія"
        pendingLabel="Видаляємо…"
        destructive
        action={() => deleteDriver(driver.id)}
      />
    </>
  );
}
