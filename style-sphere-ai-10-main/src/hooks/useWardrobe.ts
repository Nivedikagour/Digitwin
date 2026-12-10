import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  createItem,
  createClosetShare,
  deleteClosetShare,
  createOutfit,
  deleteItem,
  deleteOutfit,
  fetchItems,
  fetchOutfits,
  fetchClosetShares,
  fetchProfile,
  createOutfitBackup,
  fetchOutfitBackups,
  fetchOutfitBackup,
  restoreOutfitBackup,
  toggleFavorite,
} from "@/lib/wardrobe.api";
import type { OutfitRow, WardrobeItemRow } from "@/lib/database.types";

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      return fetchProfile(user.id);
    },
  });
}

export function useItems() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["items", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      return fetchItems(user.id);
    },
    initialData: [] as WardrobeItemRow[],
  });
}

export function useOutfits() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["outfits", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      return fetchOutfits(user.id);
    },
    initialData: [] as OutfitRow[],
  });
}

export function useWardrobeMutations() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const invalidateItems = () => qc.invalidateQueries({ queryKey: ["items", user?.id] });
  const invalidateOutfits = () => qc.invalidateQueries({ queryKey: ["outfits", user?.id] });
  const invalidateBackups = () => qc.invalidateQueries({ queryKey: ["outfit-backups", user?.id] });

  return {
    addItem: useMutation({
      mutationFn: (item: Partial<WardrobeItemRow>) => {
        if (!user) throw new Error("Sign in to add wardrobe items.");
        return createItem(user.id, item);
      },
      onSuccess: invalidateItems,
    }),
    removeItem: useMutation({ mutationFn: deleteItem, onSuccess: invalidateItems }),
    setFavorite: useMutation({
      mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) =>
        toggleFavorite(id, favorite),
      onSuccess: invalidateItems,
    }),
    saveOutfit: useMutation({
      mutationFn: (outfit: Partial<OutfitRow>) => {
        if (!user) throw new Error("Sign in to save this look.");
        return createOutfit(user.id, outfit);
      },
      onSuccess: invalidateOutfits,
    }),
    removeOutfit: useMutation({ mutationFn: deleteOutfit, onSuccess: invalidateOutfits }),
    createBackup: useMutation({
      mutationFn: (outfits: OutfitRow[]) => {
        if (!user) throw new Error("Sign in to back up outfits.");
        return createOutfitBackup(user.id, outfits);
      },
      onSuccess: invalidateBackups,
    }),
    restoreBackup: useMutation({
      mutationFn: async (backupId: string) => {
        if (!user) throw new Error("Sign in to restore outfits.");
        const snapshot = await fetchOutfitBackup(backupId);
        return restoreOutfitBackup(snapshot, user.id);
      },
      onSuccess: invalidateOutfits,
    }),
    shareCloset: useMutation({
      mutationFn: ({ email, ownerLabel }: { email: string; ownerLabel: string }) => {
        if (!user) throw new Error("Sign in to share your closet.");
        return createClosetShare(user.id, email, ownerLabel);
      },
      onSuccess: () => qc.invalidateQueries({ queryKey: ["closet-shares", user?.id] }),
    }),
    removeClosetShare: useMutation({
      mutationFn: deleteClosetShare,
      onSuccess: () => qc.invalidateQueries({ queryKey: ["closet-shares", user?.id] }),
    }),
  };
}

export function useOutfitBackups() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["outfit-backups", user?.id],
    enabled: !!user,
    queryFn: () => fetchOutfitBackups(),
    initialData: [],
  });
}

export function useClosetShares() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["closet-shares", user?.id],
    enabled: !!user,
    queryFn: () => user ? fetchClosetShares(user.id) : Promise.resolve([]),
    initialData: [],
  });
}
