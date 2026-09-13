import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // If unauthenticated, redirect to /login
  if (!user) {
    redirect("/login");
  }

  // If authenticated, stay inside the management application
  redirect("/dashboard/projects");
}
