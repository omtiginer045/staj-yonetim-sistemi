"use client";
// Danışman: "not girildi" işareti (rapor 12, karar 7).
import { notGirildi } from "@/app/eylemler/defter";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";

export function GradedButton({ internshipId }: { internshipId: string }) {
  const [state, action, key] = useFormAction(notGirildi);
  return (
    <form key={key} action={action} className="space-y-2">
      <input type="hidden" name="internshipId" value={internshipId} />
      <SubmitButton variant="secondary">Not girildi</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
