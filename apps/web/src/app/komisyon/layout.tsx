import { AppShell } from "@/components/kabuk";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell role="COMMISSION">{children}</AppShell>;
}
