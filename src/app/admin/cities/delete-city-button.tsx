"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { deleteCity } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

export function DeleteCityButton({
  cityId,
  name,
}: {
  cityId: number;
  name: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!window.confirm(`Видалити місто «${name}»?`)) {
      return;
    }

    startTransition(async () => {
      const result = await deleteCity(cityId);

      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Button
      variant="destructive"
      size="sm"
      disabled={isPending}
      onClick={handleDelete}
    >
      {isPending ? "Видаляємо…" : "Видалити"}
    </Button>
  );
}
