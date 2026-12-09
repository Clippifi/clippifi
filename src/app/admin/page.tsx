import { redirect } from "next/navigation";

// Slice 1: the waitlist is the only admin page (Needs you arrives with the engine).
export default function AdminHome() {
  redirect("/admin/waitlist");
}
