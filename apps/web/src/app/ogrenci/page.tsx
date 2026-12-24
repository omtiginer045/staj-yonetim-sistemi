// Öğrencinin ana sayfası başvurusudur; eski bağlantılar için adres durur.
import { redirect } from "next/navigation";

export default function StudentHome() {
  redirect("/ogrenci/basvuru");
}
