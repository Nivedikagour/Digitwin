import { a as useQueryClient, n as useQuery, t as useMutation } from "../_libs/tanstack__react-query.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { a as deleteClosetShare, c as fetchClosetShares, d as fetchOutfitBackups, f as fetchOutfits, g as restoreOutfitBackup, i as createOutfitBackup, l as fetchItems, n as createItem, o as deleteItem, p as fetchProfile, r as createOutfit, s as deleteOutfit, t as createClosetShare, u as fetchOutfitBackup, v as toggleFavorite } from "./wardrobe.api-DZCUlsYl.mjs";
// node_modules/.nitro/vite/services/ssr/assets/useWardrobe-BMQUcvVK.js
function useProfile() {
	const { user } = useAuth();
	return useQuery({
		queryKey: ["profile", user?.id],
		enabled: !!user,
		queryFn: async () => {
			if (!user) return null;
			return fetchProfile(user.id);
		}
	});
}
function useItems() {
	const { user } = useAuth();
	return useQuery({
		queryKey: ["items", user?.id],
		enabled: !!user,
		queryFn: async () => {
			if (!user) return [];
			return fetchItems(user.id);
		},
		initialData: []
	});
}
function useOutfits() {
	const { user } = useAuth();
	return useQuery({
		queryKey: ["outfits", user?.id],
		enabled: !!user,
		queryFn: async () => {
			if (!user) return [];
			return fetchOutfits(user.id);
		},
		initialData: []
	});
}
function useWardrobeMutations() {
	const { user } = useAuth();
	const qc = useQueryClient();
	const invalidateItems = () => qc.invalidateQueries({ queryKey: ["items", user?.id] });
	const invalidateOutfits = () => qc.invalidateQueries({ queryKey: ["outfits", user?.id] });
	const invalidateBackups = () => qc.invalidateQueries({ queryKey: ["outfit-backups", user?.id] });
	return {
		addItem: useMutation({
			mutationFn: (item) => {
				if (!user) throw new Error("Sign in to add wardrobe items.");
				return createItem(user.id, item);
			},
			onSuccess: invalidateItems
		}),
		removeItem: useMutation({
			mutationFn: deleteItem,
			onSuccess: invalidateItems
		}),
		setFavorite: useMutation({
			mutationFn: ({ id, favorite }) => toggleFavorite(id, favorite),
			onSuccess: invalidateItems
		}),
		saveOutfit: useMutation({
			mutationFn: (outfit) => {
				if (!user) throw new Error("Sign in to save this look.");
				return createOutfit(user.id, outfit);
			},
			onSuccess: invalidateOutfits
		}),
		removeOutfit: useMutation({
			mutationFn: deleteOutfit,
			onSuccess: invalidateOutfits
		}),
		createBackup: useMutation({
			mutationFn: (outfits) => {
				if (!user) throw new Error("Sign in to back up outfits.");
				return createOutfitBackup(user.id, outfits);
			},
			onSuccess: invalidateBackups
		}),
		restoreBackup: useMutation({
			mutationFn: async (backupId) => {
				if (!user) throw new Error("Sign in to restore outfits.");
				const snapshot = await fetchOutfitBackup(backupId);
				return restoreOutfitBackup(snapshot, user.id);
			},
			onSuccess: invalidateOutfits
		}),
		shareCloset: useMutation({
			mutationFn: ({ email, ownerLabel }) => {
				if (!user) throw new Error("Sign in to share your closet.");
				return createClosetShare(user.id, email, ownerLabel);
			},
			onSuccess: () => qc.invalidateQueries({ queryKey: ["closet-shares", user?.id] })
		}),
		removeClosetShare: useMutation({
			mutationFn: deleteClosetShare,
			onSuccess: () => qc.invalidateQueries({ queryKey: ["closet-shares", user?.id] })
		})
	};
}
function useOutfitBackups() {
	const { user } = useAuth();
	return useQuery({
		queryKey: ["outfit-backups", user?.id],
		enabled: !!user,
		queryFn: () => fetchOutfitBackups(),
		initialData: []
	});
}
function useClosetShares() {
	const { user } = useAuth();
	return useQuery({
		queryKey: ["closet-shares", user?.id],
		enabled: !!user,
		queryFn: () => user ? fetchClosetShares(user.id) : Promise.resolve([]),
		initialData: []
	});
}
export { useProfile as a, useOutfits as i, useItems as n, useWardrobeMutations as o, useOutfitBackups as r, useClosetShares as t };
