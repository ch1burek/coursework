"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { deleteCity } from "@/app/admin/actions";
import {
  ConfirmActionDialog,
  RowActionsMenu,
} from "@/components/admin/row-actions";

import { CityFormDialog, type CityFormData } from "./city-form-dialog";

export function CityRowActions({ city }: { city: CityFormData }) {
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

      <CityFormDialog
        city={city}
        open={editOpen}
        onOpenChange={setEditOpen}
        hideTrigger
      />

      <ConfirmActionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Видалити місто «${city.name}»?`}
        description="Місто, яке має тарифи, водіїв, користувачів або замовлення, видалити неможливо."
        confirmLabel="Видалити місто"
        pendingLabel="Видаляємо…"
        destructive
        action={() => deleteCity(city.id)}
      />
    </>
  );
}
