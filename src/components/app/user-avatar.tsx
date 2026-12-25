import BoringAvatar from "boring-avatars";
import { profileImage } from "@/lib/profile-image";
import { cn } from "@/lib/utils";

// A person's picture, or (when they have none) a soft gradient generated from their
// name or email: always the same for the same person. Never initials, on any screen, the landing
// page included (DESIGN.md → Avatars). The gradient also sits behind the picture, so a picture that
// fails to load shows the gradient instead of a hole.
// The palette sits around brand yellow so gradients feel like Clippifi.
const PALETTE = ["#FFDF1E", "#FFB38A", "#8ED1C6", "#93B7F2", "#C9A8F0"];

type Person = { name?: string | null; email?: string | null; image?: string | null };

export function UserAvatar({ user, className }: { user: Person; className?: string }) {
  const image = profileImage(user.image);
  const seed = user.email || user.name || "clippifi";
  return (
    <span className={cn("relative inline-flex size-8 shrink-0 overflow-hidden rounded-full [&>svg]:size-full!", className)}>
      <BoringAvatar name={seed} variant="marble" colors={PALETTE} square className="size-full" aria-hidden="true" />
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- avatars come from other hosts (TikTok)
        <img src={image} alt="" className="absolute inset-0 size-full object-cover" referrerPolicy="no-referrer" />
      )}
    </span>
  );
}
