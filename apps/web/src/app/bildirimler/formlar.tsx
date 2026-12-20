"use client";
// Bildirimler sayfasının istemci parçası: tümünü okundu say.
import { tumunuOkunduSay } from "@/app/eylemler/bildirim";
import { SubmitButton, useFormAction } from "@/components/form";

export function MarkAllRead() {
  const [, action] = useFormAction(tumunuOkunduSay);
  return (
    <form action={action}>
      <SubmitButton variant="secondary">Tümünü okundu say</SubmitButton>
    </form>
  );
}
