import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Shirt } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ItemCard } from "@/components/ItemCard";
import { useAuth } from "@/hooks/useAuth";
import { fetchSharedClosets } from "@/lib/wardrobe.api";

export const Route = createFileRoute("/_authenticated/shared-closet")({
  head: () => ({
    meta: [
      { title: "Shared closets — DigiTwin" },
      { name: "description", content: "Browse wardrobes shared with your DigiTwin account." },
      { property: "og:title", content: "Shared closets — DigiTwin" },
      {
        property: "og:description",
        content: "Clothing pieces your friends have chosen to share with you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SharedCloset,
});

function SharedCloset() {
  const { user } = useAuth();
  const { data: closets = [] } = useQuery({
    queryKey: ["shared-closets", user?.id],
    enabled: !!user,
    queryFn: () => fetchSharedClosets(user?.email ?? ""),
  });

  return (
    <AppShell title="Shared with me" subtitle="Closets friends have chosen to share">
      <Link
        to="/wardrobe"
        className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" /> My wardrobe
      </Link>
      {!closets.length ? (
        <div className="flex flex-col items-center gap-3 border-t border-border py-16 text-center">
          <Shirt className="size-7 text-primary" />
          <h2 className="font-display text-xl font-semibold">No shared closets yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            When a friend shares their wardrobe with your sign-in email, it will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {closets.map((closet) => (
            <section key={closet.ownerId}>
              <h2 className="mb-3 font-display text-lg font-semibold">{closet.label}’s closet</h2>
              {closet.items.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {closet.items.map((item) => (
                    <ItemCard key={item.id} item={item} readOnly />
                  ))}
                </div>
              ) : (
                <p className="border-t border-border py-5 text-sm text-muted-foreground">
                  This closet is empty for now.
                </p>
              )}
            </section>
          ))}
        </div>
      )}
    </AppShell>
  );
}
